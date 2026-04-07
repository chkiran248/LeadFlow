export interface Lead {
  id: string;
  name: string;
  type: string;
  address: string;
  email: string;
  status: 'NEW' | 'CONTACTED' | 'NURTURING' | 'INTERESTED' | 'MEETING_BOOKED';
  funnelStep: number;
  lastContacted?: string;
  mapsUrl?: string;
}

export interface AgentLog {
  id: string;
  agent: 'LEAD SCOUT' | 'CONTENT STRATEGIST' | 'CRM MANAGER' | 'SECRETARY AGENT' | 'SYSTEM';
  message: string;
  timestamp: string;
  type: 'info' | 'success' | 'warning' | 'error';
}

export interface CampaignParams {
  locationName: string;
  latLng?: { latitude: number, longitude: number };
  target: string;
  count: number;
}
