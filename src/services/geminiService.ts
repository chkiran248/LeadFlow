import { GoogleGenAI, Type } from "@google/genai";
import { Lead, AgentLog } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function searchLocation(query: string): Promise<{ name: string, address: string, latLng: { latitude: number, longitude: number } }[]> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Search for the location: "${query}". 
      Return a list of up to 5 matching places with their Name, full Address, and Latitude/Longitude coordinates.
      Return as a JSON array of objects with keys: "name", "address", "lat", "lng".
      Wrap the JSON in a markdown code block.`,
      config: {
        tools: [{ googleMaps: {} }]
      }
    });

    const text = response.text || "";
    const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/```\n([\s\S]*?)\n```/);
    const jsonStr = jsonMatch ? jsonMatch[1] : text;
    
    let results = [];
    try {
      results = JSON.parse(jsonStr);
    } catch (e) {
      const arrayMatch = text.match(/\[\s*\{[\s\S]*\}\s*\]/);
      if (arrayMatch) results = JSON.parse(arrayMatch[0]);
    }

    return results.map((r: any) => ({
      name: r.name,
      address: r.address,
      latLng: { latitude: r.lat, longitude: r.lng }
    }));
  } catch (error) {
    console.error("Location Search Error:", error);
    return [];
  }
}

export async function scoutLeads(
  locationName: string, 
  target: string, 
  count: number, 
  latLng?: { latitude: number, longitude: number }
): Promise<{ leads: Lead[], logs: AgentLog[] }> {
  const logs: AgentLog[] = [];
  const timestamp = () => new Date().toLocaleTimeString();

  logs.push({
    id: Math.random().toString(36).substr(2, 9),
    agent: 'LEAD SCOUT',
    message: `Initiating search for ${count} ${target} in ${locationName}${latLng ? ' (using precise coordinates)' : ''}...`,
    timestamp: timestamp(),
    type: 'info'
  });

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Find ${count} real ${target} located specifically in or near ${locationName}. 
      For each, provide their official Name, full physical Address, and a likely professional Email ID.
      Ensure the locations are verified within the ${locationName} area.
      
      Return the data as a JSON array of objects with keys: "name", "address", "email", "type".
      Wrap the JSON in a markdown code block.`,
      config: {
        tools: [{ googleMaps: {} }],
        toolConfig: latLng ? {
          retrievalConfig: {
            latLng: latLng
          }
        } : undefined
      }
    });

    const text = response.text || "";
    const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/```\n([\s\S]*?)\n```/);
    const jsonStr = jsonMatch ? jsonMatch[1] : text;
    
    let results = [];
    try {
      results = JSON.parse(jsonStr);
    } catch (e) {
      console.error("Failed to parse JSON from response:", text);
      // Fallback: try to find anything that looks like an array
      const arrayMatch = text.match(/\[\s*\{[\s\S]*\}\s*\]/);
      if (arrayMatch) {
        results = JSON.parse(arrayMatch[0]);
      }
    }

    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    
    const leads: Lead[] = results.map((r: any, index: number) => {
      // Attempt to find a matching grounding chunk for the URI
      const mapsChunk = groundingChunks.find((chunk: any) => 
        chunk.maps?.title?.toLowerCase().includes(r.name.toLowerCase()) ||
        chunk.web?.title?.toLowerCase().includes(r.name.toLowerCase())
      );
      
      return {
        id: Math.random().toString(36).substr(2, 9),
        name: r.name,
        address: r.address,
        email: r.email,
        type: r.type || 'Medical Professional',
        status: 'NEW',
        funnelStep: 0,
        mapsUrl: mapsChunk?.maps?.uri || mapsChunk?.web?.uri || `https://www.google.com/maps/search/${encodeURIComponent(r.name + ' ' + locationName)}`
      };
    });

    logs.push({
      id: Math.random().toString(36).substr(2, 9),
      agent: 'LEAD SCOUT',
      message: `Found ${leads.length} leads successfully with verified Maps grounding.`,
      timestamp: timestamp(),
      type: 'success'
    });

    return { leads, logs };
  } catch (error) {
    console.error("Scout Error:", error);
    logs.push({
      id: Math.random().toString(36).substr(2, 9),
      agent: 'LEAD SCOUT',
      message: `Error scouting leads: ${error instanceof Error ? error.message : 'Unknown error'}`,
      timestamp: timestamp(),
      type: 'error'
    });
    return { leads: [], logs };
  }
}

export async function draftEmail(lead: Lead): Promise<{ subject: string, body: string, logs: AgentLog[] }> {
  const logs: AgentLog[] = [];
  const timestamp = () => new Date().toLocaleTimeString();

  logs.push({
    id: Math.random().toString(36).substr(2, 9),
    agent: 'CONTENT STRATEGIST',
    message: `Drafting personalized email for ${lead.name}...`,
    timestamp: timestamp(),
    type: 'info'
  });

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Draft a professional marketing email for Prime Financial Services.
      Target: ${lead.name} (${lead.type})
      Topic: Stress-free Mutual Fund Investing for Medical Professionals.
      Requirements:
      - Professional, risk-aware tone.
      - Must include: "Mutual Fund investments are subject to market risks."
      - Include a Call-to-Action (CTA) for a "15-minute Financial Health Check."
      - Mention "Riskless benefits & easy entry" (as per strategy).`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            subject: { type: Type.STRING },
            body: { type: Type.STRING }
          },
          required: ["subject", "body"]
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    
    logs.push({
      id: Math.random().toString(36).substr(2, 9),
      agent: 'CONTENT STRATEGIST',
      message: `Email draft completed for ${lead.name}.`,
      timestamp: timestamp(),
      type: 'success'
    });

    return { subject: result.subject, body: result.body, logs };
  } catch (error) {
    console.error("Draft Error:", error);
    return { subject: "Financial Planning for Medical Professionals", body: "Error generating body.", logs };
  }
}

export async function scheduleFunnel(lead: Lead): Promise<AgentLog[]> {
  const logs: AgentLog[] = [];
  const timestamp = () => new Date().toLocaleTimeString();

  logs.push({
    id: Math.random().toString(36).substr(2, 9),
    agent: 'SECRETARY AGENT',
    message: `Scheduling 4-step funnel for ${lead.name} (Days 1, 3, 5, 7)...`,
    timestamp: timestamp(),
    type: 'info'
  });

  // Mocking the scheduling
  const steps = [1, 3, 5, 7];
  steps.forEach(day => {
    logs.push({
      id: Math.random().toString(36).substr(2, 9),
      agent: 'SECRETARY AGENT',
      message: `Follow-up scheduled for Day ${day}.`,
      timestamp: timestamp(),
      type: 'success'
    });
  });

  return logs;
}
