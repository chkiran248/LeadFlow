import express from 'express';
import { createServer as createViteServer } from 'vite';
import { google } from 'googleapis';
import cookieParser from 'cookie-parser';
import session from 'express-session';
import path from 'path';
import dotenv from 'dotenv';
import * as GenAI from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

// Initialize Gemini
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
if (!GEMINI_API_KEY) {
  console.warn("CRITICAL: GEMINI_API_KEY is not set. AI features will fail.");
}
const genAI = new GenAI.GoogleGenAI({ apiKey: GEMINI_API_KEY || '' });

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  '' // Redirect URI will be set per request
);

app.use(express.json());
app.use(cookieParser());
app.use(session({
  secret: process.env.SESSION_SECRET || 'leadflow-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'none',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000
  }
}));

// --- Gemini API Routes ---

app.post('/api/gemini/search-location', async (req, res) => {
  const { query } = req.body;
  try {
    const result = await genAI.models.generateContent({
      model: "gemini-1.5-flash",
      contents: [{ role: 'user', parts: [{ text: `Find the location: "${query}". Return a JSON array of up to 5 matching places with keys: "name", "address", "lat", "lng".` }] }],
      config: {
        tools: [{ googleSearch: {} }]
      }
    });

    const text = result.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    const results = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

    res.json(results.map((r: any) => ({
      name: r.name,
      address: r.address,
      latLng: { latitude: r.lat, longitude: r.lng }
    })));
  } catch (error) {
    console.error("Location Search Error:", error);
    res.status(500).json({ error: "Failed to search location" });
  }
});

app.post('/api/gemini/scout-leads', async (req, res) => {
  const { locationName, target, count, latLng } = req.body;
  try {
    const result = await genAI.models.generateContent({
      model: "gemini-1.5-pro",
      contents: [{ 
        role: 'user', 
        parts: [{ text: `Find ${count} real ${target} in ${locationName}. Return a JSON array of objects with keys: "name", "address", "email", "type".` }] 
      }],
      config: {
        tools: [{ googleSearch: {} }]
      }
    });

    const text = result.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    const results = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

    const groundingChunks = result.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

    const leads = results.map((r: any) => {
      const chunk = groundingChunks.find((c: any) => 
        c.web?.title?.toLowerCase().includes(r.name.toLowerCase())
      );
      return {
        id: Math.random().toString(36).substr(2, 9),
        name: r.name,
        address: r.address,
        email: r.email || `contact@${r.name.toLowerCase().replace(/\s+/g, '')}.com`,
        type: r.type || target,
        status: 'NEW',
        funnelStep: 0,
        mapsUrl: chunk?.web?.uri || `https://www.google.com/maps/search/${encodeURIComponent(r.name + ' ' + locationName)}`
      };
    });

    res.json({ leads, logs: [{
      id: Date.now().toString(),
      agent: 'LEAD SCOUT',
      message: `Successfully scouted ${leads.length} leads in ${locationName}.`,
      timestamp: new Date().toLocaleTimeString(),
      type: 'success'
    }]});
  } catch (error) {
    console.error("Scout Error:", error);
    res.status(500).json({ error: "Failed to scout leads" });
  }
});

app.post('/api/gemini/draft-email', async (req, res) => {
  const { lead } = req.body;
  try {
    const result = await genAI.models.generateContent({
      model: "gemini-1.5-flash",
      contents: [{ 
        role: 'user', 
        parts: [{ text: `Draft a professional marketing email for ${lead.name} (${lead.type}). Topic: Mutual Fund Investing. Return JSON with keys "subject" and "body".` }] 
      }],
      config: {
        responseMimeType: "application/json",
      }
    });

    const text = result.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const data = JSON.parse(text);
    res.json({ 
      subject: data.subject, 
      body: data.body, 
      logs: [{
        id: Date.now().toString(),
        agent: 'CONTENT STRATEGIST',
        message: `Drafted personalized email for ${lead.name}.`,
        timestamp: new Date().toLocaleTimeString(),
        type: 'success'
      }]
    });
  } catch (error) {
    console.error("Draft Error:", error);
    res.status(500).json({ error: "Failed to draft email" });
  }
});

// --- API Routes ---
app.get('/api/auth/url', (req, res) => {
  const origin = req.get('origin') || req.get('referer') || `https://${req.get('host')}`;
  const redirectUri = `${origin}/auth/callback`;
  
  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: ['https://www.googleapis.com/auth/gmail.compose'],
    redirect_uri: redirectUri,
    prompt: 'consent'
  });
  res.json({ url });
});

app.get('/auth/callback', async (req, res) => {
  const { code } = req.query;
  const origin = req.get('origin') || req.get('referer') || `https://${req.get('host')}`;
  const redirectUri = `${origin}/auth/callback`;

  try {
    const { tokens } = await oauth2Client.getToken({
      code: code as string,
      redirect_uri: redirectUri
    });
    (req.session as any).tokens = tokens;
    res.send('<html><body><script>window.close();</script>Authentication successful! You can close this window.</body></html>');
  } catch (error) {
    console.error('Error getting tokens:', error);
    res.status(500).send('Authentication failed');
  }
});

app.get('/api/auth/status', (req, res) => {
  res.json({ connected: !!(req.session as any).tokens });
});

app.post('/api/gmail/save-draft', async (req, res) => {
  const tokens = (req.session as any).tokens;
  if (!tokens) return res.status(401).json({ error: 'Not authenticated' });

  const { to, subject, body } = req.body;
  oauth2Client.setCredentials(tokens);
  const gmail = google.gmail({ version: 'v1', auth: oauth2Client });

  try {
    const utf8Subject = `=?utf-8?B?${Buffer.from(subject).toString('base64')}?=`;
    const messageParts = [
      `From: Prime Financial Services <primefin999@gmail.com>`,
      `To: ${to}`,
      `Subject: ${utf8Subject}`,
      'Content-Type: text/html; charset=utf-8',
      'MIME-Version: 1.0',
      '',
      body,
    ];
    const message = messageParts.join('\n');
    const encodedMessage = Buffer.from(message)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    await gmail.users.drafts.create({
      userId: 'me',
      requestBody: {
        message: {
          raw: encodedMessage,
        },
      },
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Error saving draft:', error);
    res.status(500).json({ error: 'Failed to save draft' });
  }
});

// Vite middleware for development
if (process.env.NODE_ENV !== "production") {
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: "spa",
  });
  app.use(vite.middlewares);
} else {
  const distPath = path.join(process.cwd(), 'dist');
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
