import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  MapPin, 
  Send, 
  Database,
  RefreshCw,
  Clock,
  ChevronRight
} from 'lucide-react';

import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { MetricCards } from './components/MetricCards';
import { AgentLogFeed } from './components/AgentLogFeed';
import { LeadsTable } from './components/LeadsTable';
import { EmailDraftEditor } from './components/EmailDraftEditor';

import { Lead, AgentLog, CampaignParams } from './types';
import { searchLocation, scoutLeads, draftEmail, scheduleFunnel } from './services/geminiService';

export default function App() {
  // UI State
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);
  const [currentView, setCurrentView] = useState<'dashboard' | 'leads' | 'campaigns' | 'crm'>('dashboard');
  
  // Campaign State
  const [params, setParams] = useState<CampaignParams>({
    locationName: '',
    target: 'Doctors',
    count: 5
  });
  const [locationSuggestions, setLocationSuggestions] = useState<{ name: string, address: string, latLng: { latitude: number, longitude: number } }[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<{ name: string, address: string, latLng: { latitude: number, longitude: number } } | null>(null);
  
  // Data State
  const [leads, setLeads] = useState<Lead[]>([]);
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [isLaunching, setIsLaunching] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [emailDraft, setEmailDraft] = useState<{ subject: string, body: string } | null>(null);
  
  // Gmail State
  const [isGmailConnected, setIsGmailConnected] = useState(false);
  const [gmailEmail, setGmailEmail] = useState<string | null>(null);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Check Gmail Connection
  useEffect(() => {
    fetch('/api/auth/status')
      .then(res => res.json())
      .then(data => {
        setIsGmailConnected(data.connected);
        setGmailEmail(data.email);
      })
      .catch(() => {
        setIsGmailConnected(false);
        setGmailEmail(null);
      });
  }, []);

  // Location Search Debounce
  useEffect(() => {
    if (params.locationName.length < 3) {
      setLocationSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      const results = await searchLocation(params.locationName);
      setLocationSuggestions(results);
    }, 500);
    return () => clearTimeout(timer);
  }, [params.locationName]);

  // Lead Selection -> Email Drafting
  useEffect(() => {
    if (selectedLead) {
      setEmailDraft(null);
      setSaveSuccess(false);
      const triggerDraft = async () => {
        const result = await draftEmail(selectedLead);
        setEmailDraft({ subject: result.subject, body: result.body });
        setLogs(prev => [...prev, ...result.logs]);
      };
      triggerDraft();
    }
  }, [selectedLead]);

  const handleLaunch = async () => {
    if (!selectedLocation) return;
    
    setIsLaunching(true);
    setLeads([]);
    setLogs([]);
    setSelectedLead(null);
    setEmailDraft(null);

    const result = await scoutLeads(
      selectedLocation.name, 
      params.target, 
      params.count, 
      selectedLocation.latLng
    );

    setLeads(result.leads);
    setLogs(result.logs);
    setIsLaunching(false);
    
    if (result.leads.length > 0) {
      setSelectedLead(result.leads[0]);
    }
  };

  const handleConnectGmail = () => {
    const width = 500;
    const height = 600;
    const left = window.screenX + (window.outerWidth - width) / 2;
    const top = window.screenY + (window.outerHeight - height) / 2;
    
    fetch('/api/auth/url')
      .then(res => res.json())
      .then(data => {
        window.open(data.url, 'Connect Gmail', `width=${width},height=${height},left=${left},top=${top}`);
        
        // Poll auth status instead of checking popup.closed (COOP blocks that)
        let attempts = 0;
        const pollAuth = setInterval(() => {
          attempts++;
          fetch('/api/auth/status')
            .then(res => res.json())
            .then(status => {
              if (status.connected) {
                clearInterval(pollAuth);
                setIsGmailConnected(true);
                setGmailEmail(status.email);
              }
            });
          if (attempts > 60) clearInterval(pollAuth); // Stop after 60s
        }, 1000);
      });
  };

  const handleSaveDraft = async () => {
    if (!selectedLead || !emailDraft || !isGmailConnected) return;
    
    setIsSavingDraft(true);
    try {
      const response = await fetch('/api/gmail/save-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: selectedLead.email,
          subject: emailDraft.subject,
          body: emailDraft.body
        })
      });
      
      if (response.ok) {
        setSaveSuccess(true);
        setLeads(prev => prev.map(l => 
          l.id === selectedLead.id ? { ...l, status: 'CONTACTED', funnelStep: 1 } : l
        ));
        
        const funnelLogs = await scheduleFunnel(selectedLead);
        setLogs(prev => [...prev, ...funnelLogs]);
        
        setTimeout(() => setSaveSuccess(false), 5000);
      }
    } catch (error) {
      console.error("Save Draft Error:", error);
    } finally {
      setIsSavingDraft(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-emerald-100 selection:text-emerald-900">
      <Sidebar 
        isExpanded={isSidebarExpanded} 
        onToggle={() => setIsSidebarExpanded(!isSidebarExpanded)} 
        currentView={currentView}
        onViewChange={setCurrentView}
      />

      <motion.main 
        animate={{ marginLeft: isSidebarExpanded ? 240 : 80 }}
        className="p-8 pb-24 transition-all"
      >
        <Header 
          isGmailConnected={isGmailConnected} 
          gmailEmail={gmailEmail}
          isLaunching={isLaunching} 
          onConnectGmail={handleConnectGmail} 
        />

        {currentView === 'dashboard' && (
          <>
            <MetricCards leads={leads} />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column: Controls */}
              <div className="lg:col-span-4 space-y-6">
                <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                  <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                    <Send className="w-5 h-5 text-emerald-500" />
                    Campaign Setup
                  </h2>
                  
                  <div className="space-y-5">
                    <div className="relative">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 block">Target Location</label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input 
                          type="text"
                          value={params.locationName}
                          onChange={(e) => {
                            setParams({ ...params, locationName: e.target.value });
                            setSelectedLocation(null);
                          }}
                          placeholder="City or Area..."
                          className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
                        />
                      </div>
                      
                      <AnimatePresence>
                        {locationSuggestions.length > 0 && !selectedLocation && (
                          <motion.div 
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="absolute top-full left-0 w-full bg-white border border-slate-200 rounded-xl mt-2 shadow-xl z-30 overflow-hidden"
                          >
                            {locationSuggestions.map((loc, i) => (
                              <button 
                                key={i}
                                onClick={() => {
                                  setSelectedLocation(loc);
                                  setParams({ ...params, locationName: loc.name });
                                  setLocationSuggestions([]);
                                }}
                                className="w-full px-4 py-3 text-left text-sm hover:bg-emerald-50 transition-colors border-b border-slate-50 last:border-0"
                              >
                                <div className="font-bold text-slate-800">{loc.name}</div>
                                <div className="text-[10px] text-slate-400 truncate">{loc.address}</div>
                              </button>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 block">Target Audience</label>
                      <select 
                        value={params.target}
                        onChange={(e) => setParams({ ...params, target: e.target.value })}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all appearance-none"
                      >
                        <option>Doctors</option>
                        <option>Dentists</option>
                        <option>Surgeons</option>
                        <option>Clinic Owners</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 block">Lead Count: {params.count}</label>
                      <input 
                        type="range" 
                        min="1" 
                        max="20" 
                        value={params.count}
                        onChange={(e) => setParams({ ...params, count: parseInt(e.target.value) })}
                        className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                      />
                    </div>

                    <button 
                      onClick={handleLaunch}
                      disabled={!selectedLocation || isLaunching}
                      className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 disabled:bg-slate-200 disabled:cursor-not-allowed transition-all shadow-lg shadow-slate-200 flex items-center justify-center gap-2"
                    >
                      {isLaunching ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                      {isLaunching ? 'Scouting Leads...' : 'Launch AI Campaign'}
                    </button>
                  </div>
                </section>

                <AgentLogFeed logs={logs} isLaunching={isLaunching} />
              </div>

              {/* Right Column: Results & Content */}
              <div className="lg:col-span-8 space-y-6">
                <LeadsTable leads={leads} onSelectLead={setSelectedLead} />

                <AnimatePresence>
                  {selectedLead && (
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 20 }}
                    >
                      <EmailDraftEditor 
                        selectedLead={selectedLead}
                        emailDraft={emailDraft}
                        isGmailConnected={isGmailConnected}
                        isSavingDraft={isSavingDraft}
                        saveSuccess={saveSuccess}
                        onSaveDraft={handleSaveDraft}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </>
        )}

        {currentView === 'leads' && <LeadsTable leads={leads} onSelectLead={(l) => { setSelectedLead(l); setCurrentView('dashboard'); }} />}

        {currentView === 'campaigns' && (
          <div className="space-y-6">
            <header className="mb-8">
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">Active Campaigns</h1>
              <p className="text-slate-500">Track the progress of your automated marketing funnels.</p>
            </header>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {leads.filter(l => l.status !== 'NEW').length > 0 ? (
                leads.filter(l => l.status !== 'NEW').map(lead => (
                  <div key={lead.id} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                          <Send className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-800">{lead.name}</h3>
                          <p className="text-xs text-slate-400">Campaign started on {new Date().toLocaleDateString()}</p>
                        </div>
                      </div>
                      <span className="px-2 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-bold uppercase tracking-wider">Active</span>
                    </div>
                    <div className="space-y-4">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-slate-400 uppercase tracking-widest">Funnel Progress</span>
                        <span className="text-emerald-600">Step {lead.funnelStep} of 4</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 transition-all" style={{ width: `${(lead.funnelStep / 4) * 100}%` }} />
                      </div>
                      <div className="flex justify-between items-center pt-4 border-t border-slate-50">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <Clock className="w-3 h-3" />
                          Next follow-up in 2 days
                        </div>
                        <button 
                          onClick={() => {
                            setSelectedLead(lead);
                            setCurrentView('dashboard');
                          }}
                          className="text-xs font-bold text-emerald-600 hover:underline"
                        >
                          View Details
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-2 py-20 bg-white border border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center text-slate-400">
                  <Send className="w-12 h-12 mb-4 opacity-20" />
                  <p className="text-lg font-medium">No active campaigns</p>
                  <p className="text-sm">Launch a campaign from the dashboard to start a funnel.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {currentView === 'crm' && (
          <div className="space-y-6">
            <header className="mb-8">
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">CRM Database</h1>
              <p className="text-slate-500">Structured data storage for all your business relationships.</p>
            </header>
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600">
                  <Database className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-800">LeadFlow CRM Storage</h2>
                  <p className="text-sm text-slate-500">Structured data storage for Prime Financial Services</p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/50">
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Lead ID</th>
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Name</th>
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Email</th>
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</th>
                      <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Funnel Step</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {leads.map((l) => (
                      <tr key={l.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 text-xs font-mono text-slate-400">{l.id}</td>
                        <td className="px-6 py-4 text-sm font-bold text-slate-700">{l.name}</td>
                        <td className="px-6 py-4 text-xs text-slate-500">{l.email}</td>
                        <td className="px-6 py-4">
                          <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${l.status === 'NEW' ? 'bg-blue-50 text-blue-600' : 'bg-emerald-50 text-emerald-600'}`}>
                            {l.status}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden max-w-[60px]">
                              <div className="h-full bg-emerald-500" style={{ width: `${(l.funnelStep / 4) * 100}%` }} />
                            </div>
                            <span className="text-[10px] font-bold text-slate-500">Step {l.funnelStep}/4</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {leads.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-slate-400 text-sm italic">
                          No data in CRM storage.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </motion.main>

      <motion.footer 
        animate={{ left: isSidebarExpanded ? 240 : 80 }}
        className="fixed bottom-0 right-0 h-10 bg-white border-t border-slate-200 px-6 flex items-center justify-between z-40 transition-all"
      >
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Server Online</span>
          </div>
          <div className="h-4 w-px bg-slate-200" />
          <span className="text-[10px] font-medium text-slate-400">LeadFlow AI Orchestrator v1.1.0</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-[10px] font-medium text-slate-400">Prime Financial Services • Confidential</span>
        </div>
      </motion.footer>
    </div>
  );
}
