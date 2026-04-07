import React, { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Activity, Search, CheckCircle2, AlertCircle, X, Clock } from 'lucide-react';
import { AgentLog } from '../types';

interface AgentLogFeedProps {
  logs: AgentLog[];
  isLaunching: boolean;
}

export const AgentLogFeed: React.FC<AgentLogFeedProps> = ({ logs, isLaunching }) => {
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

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
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[600px]">
      <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 rounded-t-2xl">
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
  );
};
