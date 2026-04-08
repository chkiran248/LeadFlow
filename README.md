# ⚡ LeadFlow AI Orchestrator

**LeadFlow AI** is a fully autonomous B2B lead generation and outreach orchestrator powered by Gemini models, Google Cloud, and Real-World Location Data. It seamlessly bridges the gap between searching for business prospects locally and executing hyper-personalized, high-conversion cold email campaigns instantly.

![LeadFlow Dashboard](public/vite.svg) *<!-- Replace with a screenshot of your dashboard for the final submission -->*

## 🌟 The Problem
Startups and sales teams spend hundreds of hours manually scraping Google Maps for local businesses, verifying email domains, and writing personalized cold emails. It's a disjointed, tedious process that limits scale. 

## 💡 Our Solution
LeadFlow orchestrates an end-to-end AI workflow in a single click:
1. **Intelligent Scouting:** Uses real-time OpenStreetMap APIs to map out target businesses (e.g., "Medical Clinics in Bangalore").
2. **AI Processing:** Google Gemini autonomously validates the raw geodata and categorizes the B2B leads.
3. **Generative Outreach:** Gemini dynamically drafts highly targeted, professional marketing emails tailored specifically to the nuanced context of each business.
4. **Instant Action (Gmail API):** Using seamless Google OAuth2 integration, the AI saves the newly generated, personalized email directly into your physical Gmail Drafts folder, ready to hit "Send".

## 🚀 Key Features

*   **Real-time Location Intelligence**: Completely bypasses outdated AI hallucinations by pulling live geographic entity data from the OpenStreetMap Nominatim API.
*   **Gemini-Powered Engine**: Leverages the blazing speed of `gemini-2.0-flash` to structure chaotic web data into actionable CRM leads and write beautiful HTML-rich marketing copy.
*   **No-Crash Architecture**: Built-in rate-limit handling and intelligent fallbacks ensure the app remains 100% stable during high-stress usage.
*   **One-Click Gmail Synchronicity**: Secure OAuth 2.0 flow natively hooks into the user's Google Workspace to perform `gmail.users.drafts.create` actions. 
*   **Fully Serverless deployment**: Hosted resiliently on **Google Cloud Run**.

## 🛠️ Technology Stack

*   **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion
*   **Backend**: Node.js, Express, TypeScript (`tsx`)
*   **AI Engine**: Google Gemini API (`@google/genai`)
*   **Integrations**: OpenStreetMap API, Google Auth Library (`googleapis`), Gmail API
*   **Infrastructure**: Docker/Buildpacks, Google Cloud Run

## 💻 Local Execution

1. Build & Install Dependencies
```bash
npm install
```

2. Setup `.env`
```bash
GEMINI_API_KEY=your_key_here
GOOGLE_CLIENT_ID=your_oauth_id_here
GOOGLE_CLIENT_SECRET=your_oauth_secret_here
SESSION_SECRET=super_secret_key
```

3. Run the development environment
```bash
npm run dev
```

---
*Built with ❤️ for the Google AI Hackathon.*
