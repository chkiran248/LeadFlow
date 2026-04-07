import { Lead, AgentLog } from "../types";

export async function searchLocation(query: string): Promise<{ name: string, address: string, latLng: { latitude: number, longitude: number } }[]> {
  try {
    const response = await fetch('/api/gemini/search-location', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query })
    });
    if (!response.ok) throw new Error('Failed to search location');
    return await response.json();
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
  try {
    const response = await fetch('/api/gemini/scout-leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ locationName, target, count, latLng })
    });
    if (!response.ok) throw new Error('Failed to scout leads');
    return await response.json();
  } catch (error) {
    console.error("Scout Error:", error);
    return { leads: [], logs: [] };
  }
}

export async function draftEmail(lead: Lead): Promise<{ subject: string, body: string, logs: AgentLog[] }> {
  try {
    const response = await fetch('/api/gemini/draft-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lead })
    });
    if (!response.ok) throw new Error('Failed to draft email');
    return await response.json();
  } catch (error) {
    console.error("Draft Error:", error);
    return { subject: "Financial Planning for Medical Professionals", body: "Error generating body.", logs: [] };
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
