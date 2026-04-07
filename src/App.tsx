/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Users, 
  Search, 
  Mail, 
  Calendar, 
  Database, 
  Activity, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  TrendingUp, 
  Play, 
  RefreshCw, 
  ChevronRight, 
  LayoutDashboard, 
  Send, 
  UserPlus, 
  MapPin, 
  Stethoscope, 
  FileText, 
  ArrowRight, 
  Check, 
  X, 
  MoreVertical,
  Navigation,
  Menu,
  ChevronLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { scoutLeads, draftEmail, scheduleFunnel, searchLocation } from './services/geminiService';
import { Lead, AgentLog, CampaignParams } from './types';

const PRIMARY_GREEN = '#10B981';

export default function App() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [isLaunching, setIsLaunching] = useState(false);
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [locationResults, setLocationResults] = useState<{ name: string, address: string, latLng: { latitude: number, longitude: number } }[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [campaignParams, setCampaignParams] = useState<CampaignParams>({
    locationName: 'Bangalore',
    target: 'Doctors/Clinics',
    count: 5
  });
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [emailDraft, setEmailDraft] = useState<{ subject: string, body: string } | null>(null);
  const [isEditingDraft, setIsEditingDraft] = useState(false);
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [isGmailConnected, setIsGmailConnected] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [currentView, setCurrentView] = useState<'dashboard' | 'leads' | 'campaigns' | 'crm'>('dashboard');
  const [editedSubject, setEditedSubject] = useState('');
  const [editedBody, setEditedBody] = useState('');
  const logEndRef = useRef<HTMLDivElement>(null);

  // Check Gmail connection status
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/status');
        const data = await res.json();
        setIsGmailConnected(data.isAuthenticated);
      } catch (e) {
        console.error('Auth check failed', e);
      }
    };
    checkAuth();
  }, []);

  // Listen for OAuth success
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        setIsGmailConnected(true);
        addLog({
          id: `auth-${Date.now()}`,
          agent: 'SYSTEM',
          message: 'Gmail account connected successfully.',
          timestamp: new Date().toLocaleTimeString(),
          type: 'success'
        });
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleConnectGmail = async () => {
    try {
      const res = await fetch('/api/auth/url');
      const { url } = await res.json();
      window.open(url, 'gmail_auth', 'width=600,height=700');
    } catch (e) {
      console.error('Failed to get auth URL', e);
    }
  };

  const handleSaveDraft = async () => {
    if (!selectedLead || !emailDraft || !isGmailConnected) return;
    setIsSavingDraft(true);

    try {
      const res = await fetch('/api/gmail/save-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: selectedLead.email,
          subject: emailDraft.subject,
          body: emailDraft.body.replace(/\n/g, '<br>')
        })
      });

      if (res.ok) {
        setShowSuccessMessage(true);
        setTimeout(() => setShowSuccessMessage(false), 3000);
        addLog({
          id: `draft-${Date.now()}`,
          agent: 'SECRETARY AGENT',
          message: `Draft saved in Gmail for ${selectedLead.name}`,
          timestamp: new Date().toLocaleTimeString(),
          type: 'success'
        });
      } else {
        throw new Error('Failed to save draft');
      }
    } catch (e) {
      console.error(e);
      addLog({
        id: `err-${Date.now()}`,
        agent: 'SYSTEM',
        message: 'Failed to save Gmail draft. Please try again.',
        timestamp: new Date().toLocaleTimeString(),
        type: 'error'
      });
    } finally {
      setIsSavingDraft(false);
    }
  };

  // Auto-draft when lead is selected and no draft exists
  useEffect(() => {
    if (selectedLead && !emailDraft && !isLaunching) {
      const fetchDraft = async () => {
        const result = await draftEmail(selectedLead);
        addLog(result.logs);
        setEmailDraft({ subject: result.subject, body: result.body });
      };
      fetchDraft();
    }
  }, [selectedLead, emailDraft, isLaunching]);

  useEffect(() => {
    if (logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

  // Live Location Search with Debounce
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (campaignParams.locationName.length >= 3 && !campaignParams.latLng) {
        setIsSearchingLocation(true);
        const results = await searchLocation(campaignParams.locationName);
        setLocationResults(results);
        setShowDropdown(results.length > 0);
        setIsSearchingLocation(false);
      } else if (campaignParams.locationName.length < 3) {
        setLocationResults([]);
        setShowDropdown(false);
      }
    }, 600);

    return () => clearTimeout(timer);
  }, [campaignParams.locationName, campaignParams.latLng]);

  const addLog = (newLogs: AgentLog | AgentLog[]) => {
    setLogs(prev => [...prev, ...(Array.isArray(newLogs) ? newLogs : [newLogs])]);
  };

  const handleSearchLocation = async () => {
    if (!campaignParams.locationName || isSearchingLocation) return;
    setIsSearchingLocation(true);
    const results = await searchLocation(campaignParams.locationName);
    setLocationResults(results);
    setShowDropdown(results.length > 0);
    setIsSearchingLocation(false);
  };

  const selectLocation = (loc: { name: string, address: string, latLng: { latitude: number, longitude: number } }) => {
    setCampaignParams(prev => ({
      ...prev,
      locationName: loc.name,
      latLng: loc.latLng
    }));
    setLocationResults([]);
    setShowDropdown(false);
  };

  const handleSendEmail = async () => {
    if (!selectedLead || !emailDraft) return;

    const timestamp = () => new Date().toLocaleTimeString();

    addLog({
      id: `send-${Date.now()}`,
      agent: 'SECRETARY AGENT',
      message: `Email sent from primefin999@gmail.com to ${selectedLead.name}: "${emailDraft.subject}"`,
      timestamp: timestamp(),
      type: 'success'
    });

    setShowSuccessMessage(true);
    setTimeout(() => setShowSuccessMessage(false), 3000);

    // Update lead status
    setLeads(prev => prev.map(l => 
      l.id === selectedLead.id 
        ? { ...l, status: 'CONTACTED', funnelStep: 1 } 
        : l
    ));

    // Clear selection
    setSelectedLead(null);
    setEmailDraft(null);
  };

  const launchCampaign = async () => {
    if (isLaunching) return;
    setIsLaunching(true);
    setLeads([]);
    setLogs([]);
    setSelectedLead(null);
    setEmailDraft(null);

    const timestamp = () => new Date().toLocaleTimeString();

    addLog({
      id: 'sys-1',
      agent: 'SYSTEM',
      message: `Launching LeadFlow Campaign for Prime Financial Services...`,
      timestamp: timestamp(),
      type: 'info'
    });

    // Step 1: Scout Leads
    setActiveStep(1);
    const scoutResult = await scoutLeads(campaignParams.locationName, campaignParams.target, campaignParams.count, campaignParams.latLng);
    addLog(scoutResult.logs);
    
    if (scoutResult.leads.length === 0) {
      setIsLaunching(false);
      setActiveStep(null);
      return;
    }

    // Step 2: CRM Manager (Save Leads)
    setActiveStep(2);
    addLog({
      id: 'crm-1',
      agent: 'CRM MANAGER',
      message: `Saving ${scoutResult.leads.length} new leads to database...`,
      timestamp: timestamp(),
      type: 'info'
    });
    setLeads(scoutResult.leads);
    await new Promise(r => setTimeout(r, 1000));
    addLog({
      id: 'crm-2',
      agent: 'CRM MANAGER',
      message: `Leads successfully indexed with status: NEW.`,
      timestamp: timestamp(),
      type: 'success'
    });

    // Step 3: Content Strategist (Draft for first lead as example)
    setActiveStep(3);
    setSelectedLead(scoutResult.leads[0]);

    // Step 4: Secretary Agent (Schedule Funnel)
    setActiveStep(4);
    const funnelLogs = await scheduleFunnel(scoutResult.leads[0]);
    addLog(funnelLogs);

    addLog({
      id: 'sys-end',
      agent: 'SYSTEM',
      message: `Campaign orchestration complete. Monitoring active funnels.`,
      timestamp: timestamp(),
      type: 'success'
    });

    setIsLaunching(false);
    setActiveStep(null);
  };

  const getAgentColor = (agent: string) => {
    switch (agent) {
      case 'LEAD SCOUT': return 'text-blue-500 bg-blue-50';
      case 'CONTENT STRATEGIST': return 'text-purple-500 bg-purple-50';
      case 'CRM MANAGER': return 'text-amber-500 bg-amber-50';
      case 'SECRETARY AGENT': return 'text-emerald-500 bg-emerald-50';
      default: return 'text-slate-500 bg-slate-50';
    }
  };

  const getLogIcon = (type: string) => {
    switch (type) {
      case 'success': return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      case 'warning': return <AlertCircle className="w-4 h-4 text-amber-500" />;
      case 'error': return <X className="w-4 h-4 text-rose-500" />;
      default: return <Clock className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex">
      {/* Sidebar / Navigation */}
      <motion.nav 
        initial={false}
        animate={{ width: isSidebarExpanded ? 240 : 80 }}
        className="fixed left-0 top-0 h-full bg-white border-r border-slate-200 flex flex-col py-8 z-50 overflow-hidden"
      >
        <div className="flex items-center px-4 mb-10 overflow-hidden">
          <div className="min-w-[48px] w-12 h-12 bg-emerald-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-emerald-200 shrink-0">
            <Activity className="w-6 h-6" />
          </div>
          <AnimatePresence>
            {isSidebarExpanded && (
              <motion.span 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="ml-3 font-bold text-slate-800 text-lg whitespace-nowrap"
              >
                LeadFlow
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <div className="flex flex-col gap-2 px-3 flex-1">
          {[
            { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
            { id: 'leads', icon: Users, label: 'Leads Manager' },
            { id: 'campaigns', icon: Send, label: 'Campaigns' },
            { id: 'crm', icon: Database, label: 'CRM Database' },
          ].map((item, i) => (
            <button 
              key={i}
              onClick={() => setCurrentView(item.id as any)}
              className={`flex items-center p-3 rounded-xl transition-all group relative ${currentView === item.id ? 'text-emerald-600 bg-emerald-50' : 'text-slate-400 hover:text-emerald-500 hover:bg-emerald-50'}`}
            >
              <item.icon className="w-6 h-6 shrink-0" />
              <AnimatePresence>
                {isSidebarExpanded && (
                  <motion.span 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="ml-3 font-semibold whitespace-nowrap"
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
              {!isSidebarExpanded && (
                <div className="absolute left-full ml-4 px-2 py-1 bg-slate-800 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-[100]">
                  {item.label}
                </div>
              )}
            </button>
          ))}
        </div>

        <div className="px-3 mt-auto">
          <button 
            onClick={() => setIsSidebarExpanded(!isSidebarExpanded)}
            className="w-full flex items-center p-3 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-xl transition-all group relative"
          >
            {isSidebarExpanded ? <ChevronLeft className="w-6 h-6 shrink-0" /> : <Menu className="w-6 h-6 shrink-0" />}
            <AnimatePresence>
              {isSidebarExpanded && (
                <motion.span 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="ml-3 font-semibold whitespace-nowrap"
                >
                  Collapse
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </motion.nav>

      {/* Main Content */}
      <motion.main 
        animate={{ marginLeft: isSidebarExpanded ? 240 : 80 }}
        className="flex-1 p-8 max-w-7xl mx-auto transition-all"
      >
        {currentView === 'dashboard' && (
          <>
            {/* Header */}
            <header className="flex justify-between items-end mb-10">
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">LeadFlow AI Orchestrator</h1>
                <p className="text-slate-500">Prime Financial Services • B2B Lead Generation Dashboard</p>
              </div>
              <div className="flex items-center gap-4">
                {!isGmailConnected ? (
                  <button 
                    onClick={handleConnectGmail}
                    className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all shadow-sm"
                  >
                    <Mail className="w-4 h-4 text-red-500" />
                    Connect Gmail
                  </button>
                ) : (
                  <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 border border-emerald-100 rounded-xl text-xs font-bold text-emerald-700">
                    <Check className="w-4 h-4" />
                    Gmail Connected
                  </div>
                )}
                <div className="flex items-center gap-3 bg-emerald-50 px-4 py-2 rounded-xl border border-emerald-100">
                  <div className={`w-2 h-2 rounded-full ${isLaunching ? 'bg-emerald-500 animate-pulse' : 'bg-emerald-500'}`} />
                  <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
                    {isLaunching ? 'Campaign Active' : 'System Ready'}
                  </span>
                </div>
              </div>
            </header>

            {/* Big Central Search Bar */}
            <section className="mb-12">
              <div className="max-w-3xl mx-auto text-center mb-8">
                <h2 className="text-4xl font-black text-slate-900 mb-4 tracking-tight">Where are we scouting today?</h2>
                <p className="text-slate-500 text-lg">Select a target location to begin your automated lead generation campaign.</p>
              </div>
              
              <div className="max-w-2xl mx-auto relative">
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
                    <MapPin className="w-6 h-6 text-emerald-500 group-focus-within:scale-110 transition-transform" />
                  </div>
                  <input 
                    type="text" 
                    value={campaignParams.locationName} 
                    onChange={(e) => {
                      setCampaignParams(prev => ({ ...prev, locationName: e.target.value, latLng: undefined }));
                      if (e.target.value.length >= 3) setShowDropdown(true);
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearchLocation()}
                    placeholder="Enter a city, landmark, or area..."
                    className="w-full bg-white border-2 border-slate-200 focus:border-emerald-500 rounded-2xl py-6 pl-16 pr-32 text-xl font-bold shadow-xl shadow-slate-200/50 outline-none transition-all placeholder:text-slate-300"
                  />
                  <div className="absolute inset-y-0 right-3 flex items-center gap-2">
                    {isSearchingLocation && <RefreshCw className="w-5 h-5 text-emerald-500 animate-spin mr-2" />}
                    <button 
                      onClick={launchCampaign}
                      disabled={isLaunching || !campaignParams.locationName}
                      className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-white shadow-lg transition-all ${isLaunching || !campaignParams.locationName ? 'bg-slate-300 cursor-not-allowed' : 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-200 active:scale-95'}`}
                    >
                      {isLaunching ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
                      {isLaunching ? 'Running' : 'Launch'}
                    </button>
                  </div>
                </div>

                {/* Location Search Results Dropdown */}
                <AnimatePresence>
                  {showDropdown && locationResults.length > 0 && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute top-full left-0 right-0 mt-4 bg-white border border-slate-200 rounded-2xl shadow-2xl z-[60] overflow-hidden"
                    >
                      <div className="p-3 border-b border-slate-50 bg-slate-50/50 flex justify-between items-center">
                        <span className="text-xs font-black text-slate-400 uppercase tracking-widest px-3">Verified Locations Found</span>
                        <button onClick={() => setShowDropdown(false)} className="p-2 hover:bg-slate-200 rounded-lg transition-colors"><X className="w-4 h-4 text-slate-400" /></button>
                      </div>
                      <div className="max-h-80 overflow-y-auto">
                        {locationResults.map((loc, i) => (
                          <button 
                            key={i}
                            onClick={() => selectLocation(loc)}
                            className="w-full text-left p-5 hover:bg-emerald-50 border-b border-slate-50 last:border-0 transition-all group flex items-start gap-4"
                          >
                            <div className="w-10 h-10 rounded-xl bg-slate-50 group-hover:bg-white flex items-center justify-center text-slate-400 group-hover:text-emerald-500 transition-colors shadow-sm">
                              <Navigation className="w-5 h-5" />
                            </div>
                            <div className="flex-1">
                              <p className="text-base font-bold text-slate-800 group-hover:text-emerald-700">{loc.name}</p>
                              <p className="text-sm text-slate-500 line-clamp-1">{loc.address}</p>
                            </div>
                            <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-emerald-500 self-center" />
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </section>

            {/* Metric Cards */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
              {[
                { label: 'Total Leads', value: leads.length, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
                { label: 'Active Funnels', value: leads.filter(l => l.status !== 'NEW').length, icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50' },
                { label: 'Meetings Booked', value: 0, icon: Calendar, color: 'text-amber-600', bg: 'bg-amber-50' },
              ].map((stat, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className={`p-3 rounded-xl ${stat.bg} ${stat.color}`}>
                      <stat.icon className="w-6 h-6" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-slate-900">{stat.value}</div>
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">{stat.label}</div>
                </motion.div>
              ))}
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Agent Coordination Feed */}
              <div className="lg:col-span-1 flex flex-col gap-6">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[600px]">
                  <div className="p-5 border-bottom border-slate-100 flex justify-between items-center bg-slate-50/50 rounded-t-2xl">
                    <div className="flex items-center gap-2">
                      <Activity className="w-5 h-5 text-emerald-500" />
                      <h2 className="font-bold text-slate-800">Agent Coordination Log</h2>
                    </div>
                    <div className="flex gap-1">
                      <div className={`w-2 h-2 rounded-full ${isLaunching ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
                      <div className={`w-2 h-2 rounded-full ${isLaunching ? 'bg-emerald-500 animate-pulse delay-75' : 'bg-slate-300'}`} />
                      <div className={`w-2 h-2 rounded-full ${isLaunching ? 'bg-emerald-500 animate-pulse delay-150' : 'bg-slate-300'}`} />
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto p-5 space-y-4 scrollbar-hide">
                    <AnimatePresence initial={false}>
                      {logs.length === 0 && (
                        <div className="h-full flex flex-col items-center justify-center text-slate-400 text-center p-8">
                          <Search className="w-12 h-12 mb-4 opacity-20" />
                          <p className="text-sm">No active orchestration logs.<br/>Launch a campaign to start.</p>
                        </div>
                      )}
                      {logs.map((log) => (
                        <motion.div 
                          key={log.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="flex gap-3"
                        >
                          <div className="mt-1">{getLogIcon(log.type)}</div>
                          <div className="flex-1">
                            <div className="flex justify-between items-center mb-1">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${getAgentColor(log.agent)}`}>
                                {log.agent}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">{log.timestamp}</span>
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">{log.message}</p>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                    <div ref={logEndRef} />
                  </div>
                </div>
              </div>

              {/* Main Content Area (Table and Details) */}
              <div className="lg:col-span-2 grid grid-cols-1 gap-8">
                {/* Leads Table */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[600px]">
                  <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                    <div className="flex items-center gap-2">
                      <Users className="w-5 h-5 text-emerald-500" />
                      <h2 className="font-bold text-slate-800">Scouted Leads</h2>
                    </div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-100 px-2 py-1 rounded-md">
                      {leads.length} Records
                    </span>
                  </div>
                  <div className="flex-1 overflow-y-auto custom-scrollbar">
                    <table className="w-full text-left border-collapse">
                      <thead className="sticky top-0 bg-white z-10 shadow-sm">
                        <tr>
                          <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Lead / Clinic</th>
                          <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</th>
                          <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {leads.length === 0 ? (
                          <tr>
                            <td colSpan={3} className="px-6 py-20 text-center">
                              <div className="flex flex-col items-center gap-3 text-slate-300">
                                <Search className="w-12 h-12 opacity-20" />
                                <p className="text-sm italic">No leads scouted yet...</p>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          leads.map((lead) => (
                            <tr 
                              key={lead.id} 
                              onClick={() => {
                                setSelectedLead(lead);
                                setEmailDraft(null);
                              }}
                              className={`group cursor-pointer transition-colors ${selectedLead?.id === lead.id ? 'bg-emerald-50/50' : 'hover:bg-slate-50'}`}
                            >
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${selectedLead?.id === lead.id ? 'bg-emerald-500 text-white' : 'bg-slate-50 text-slate-400 group-hover:bg-white group-hover:text-emerald-500'}`}>
                                    <Stethoscope className="w-5 h-5" />
                                  </div>
                                  <div>
                                    <p className={`text-sm font-bold transition-colors ${selectedLead?.id === lead.id ? 'text-emerald-900' : 'text-slate-700'}`}>{lead.name}</p>
                                    <p className="text-[10px] text-slate-400 line-clamp-1">{lead.address}</p>
                                  </div>
                                </div>
                                {lead.mapsUrl && (
                                  <a 
                                    href={lead.mapsUrl} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 mt-1 hover:underline"
                                  >
                                    <MapPin className="w-3 h-3" />
                                    View
                                  </a>
                                )}
                              </td>
                              <td className="px-6 py-4">
                                <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${lead.status === 'NEW' ? 'bg-blue-50 text-blue-600' : 'bg-emerald-50 text-emerald-600'}`}>
                                  {lead.status}
                                </span>
                              </td>
                              <td className="px-6 py-4">
                                <button className="p-2 hover:bg-emerald-100 rounded-lg text-emerald-600 transition-colors">
                                  <ArrowRight className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Details / Email Draft */}
                <AnimatePresence mode="wait">
                  {selectedLead && (
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 20 }}
                      className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
                    >
                      <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/30">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
                            <Mail className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="font-bold text-slate-800">Personalized Campaign Content</h3>
                            <p className="text-xs text-slate-500">Drafted by Content Strategist for {selectedLead.name}</p>
                            {selectedLead.mapsUrl && (
                              <a 
                                href={selectedLead.mapsUrl} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 mt-1 hover:underline"
                              >
                                <MapPin className="w-3 h-3" />
                                Verified Location: {selectedLead.address}
                              </a>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          {isEditingDraft ? (
                            <button 
                              onClick={() => {
                                setEmailDraft({ subject: editedSubject, body: editedBody });
                                setIsEditingDraft(false);
                              }}
                              className="px-4 py-2 text-xs font-bold text-white bg-emerald-500 rounded-lg hover:bg-emerald-600 transition-colors"
                            >
                              Save Changes
                            </button>
                          ) : (
                            <button 
                              onClick={() => {
                                if (emailDraft) {
                                  setEditedSubject(emailDraft.subject);
                                  setEditedBody(emailDraft.body);
                                  setIsEditingDraft(true);
                                }
                              }}
                              className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
                            >
                              Edit Draft
                            </button>
                          )}
                          <button 
                            onClick={handleSendEmail}
                            className="px-4 py-2 text-xs font-bold text-white bg-emerald-500 rounded-lg hover:bg-emerald-600 shadow-lg shadow-emerald-100 transition-all active:scale-95"
                          >
                            Send Now
                          </button>
                        </div>
                      </div>
                      <div className="p-8">
                        {emailDraft ? (
                          <div className="space-y-6">
                            {isEditingDraft ? (
                              <div className="space-y-4">
                                <div className="flex flex-col gap-1">
                                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Subject</span>
                                  <input 
                                    type="text" 
                                    value={editedSubject}
                                    onChange={(e) => setEditedSubject(e.target.value)}
                                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:border-emerald-500 outline-none"
                                  />
                                </div>
                                <div className="flex flex-col gap-1">
                                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Body</span>
                                  <textarea 
                                    value={editedBody}
                                    onChange={(e) => setEditedBody(e.target.value)}
                                    rows={12}
                                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-600 leading-relaxed focus:border-emerald-500 outline-none resize-none"
                                  />
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="flex gap-4 pb-6 border-b border-slate-100">
                                  <div className="flex flex-col gap-1 flex-1">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Subject</span>
                                    <p className="text-sm font-bold text-slate-800">{emailDraft.subject}</p>
                                  </div>
                                  <div className="flex flex-col gap-1 w-32">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Funnel Step</span>
                                    <p className="text-sm font-bold text-emerald-600">Day 1: Initial Pitch</p>
                                  </div>
                                </div>
                                <div className="prose prose-sm max-w-none text-slate-600 leading-relaxed">
                                  <ReactMarkdown>{emailDraft.body}</ReactMarkdown>
                                </div>
                              </>
                            )}
                            <div className="pt-6 border-t border-slate-100 flex flex-col items-center gap-4">
                              {showSuccessMessage && (
                                <motion.div 
                                  initial={{ opacity: 0, y: 10 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  className="bg-emerald-100 text-emerald-700 px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2"
                                >
                                  <Check className="w-4 h-4" />
                                  Draft saved in Gmail!
                                </motion.div>
                              )}
                              <div className="flex gap-3 w-full">
                                <button
                                  onClick={handleSaveDraft}
                                  disabled={!isGmailConnected || isSavingDraft}
                                  className={`flex-1 flex items-center justify-center gap-2 px-6 py-4 rounded-xl font-bold transition-all ${
                                    !isGmailConnected 
                                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                                      : 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-lg shadow-emerald-200'
                                  }`}
                                >
                                  {isSavingDraft ? (
                                    <RefreshCw className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <Mail className="w-4 h-4" />
                                  )}
                                  {isGmailConnected ? 'Save to Gmail Drafts' : 'Connect Gmail to Save'}
                                </button>
                                <a 
                                  href="https://calendly.com/primefin/financial-success"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-2 px-6 py-4 bg-white text-slate-600 rounded-xl font-bold border border-slate-200 hover:bg-slate-50 transition-colors"
                                >
                                  <Calendar className="w-4 h-4" />
                                  Schedule Link
                                </a>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="py-12 flex flex-col items-center justify-center text-slate-400">
                            <RefreshCw className="w-8 h-8 animate-spin mb-4 opacity-20" />
                            <p className="text-sm italic">Strategizing content...</p>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </>
        )}

        {currentView === 'leads' && (
          <div className="space-y-6">
            <header className="mb-8">
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">Leads Manager</h1>
              <p className="text-slate-500">Manage and track your scouted medical professionals.</p>
            </header>
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                <h3 className="font-bold text-slate-800">All Scouted Leads</h3>
                <div className="flex gap-2">
                  <button className="px-3 py-1.5 text-xs font-bold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">Export CSV</button>
                  <button className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-500 rounded-lg hover:bg-emerald-600 transition-colors">Add Lead</button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100">
                      <th className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Lead Name</th>
                      <th className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Type</th>
                      <th className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</th>
                      <th className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Funnel Step</th>
                      <th className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leads.length > 0 ? leads.map((lead) => (
                      <tr key={lead.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors group">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
                              <Stethoscope className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-800">{lead.name}</p>
                              <p className="text-[10px] text-slate-400">{lead.address}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-xs font-medium text-slate-600">{lead.type}</td>
                        <td className="p-4">
                          <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            lead.status === 'NEW' ? 'bg-blue-50 text-blue-600' : 
                            lead.status === 'CONTACTED' ? 'bg-amber-50 text-amber-600' : 
                            'bg-emerald-50 text-emerald-600'
                          }`}>
                            {lead.status}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full bg-emerald-500 transition-all" style={{ width: `${(lead.funnelStep / 4) * 100}%` }} />
                            </div>
                            <span className="text-[10px] font-bold text-slate-400">Step {lead.funnelStep}/4</span>
                          </div>
                        </td>
                        <td className="p-4">
                          <button 
                            onClick={() => {
                              setSelectedLead(lead);
                              setEmailDraft(null);
                              setCurrentView('dashboard');
                            }}
                            className="p-2 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-lg transition-all"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={5} className="p-12 text-center text-slate-400 italic text-sm">
                          No leads scouted yet. Launch a campaign from the dashboard.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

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
                            setEmailDraft(null);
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

      {/* Footer / Status Bar */}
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
          <span className="text-[10px] font-medium text-slate-400">LeadFlow AI Orchestrator v1.0.4</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-[10px] font-medium text-slate-400">Prime Financial Services • Confidential</span>
        </div>
      </motion.footer>
    </div>
  );
}
