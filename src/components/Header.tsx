import React from 'react';
import { Mail, Check } from 'lucide-react';

interface HeaderProps {
  isGmailConnected: boolean;
  gmailEmail: string | null;
  isLaunching: boolean;
  onConnectGmail: () => void;
}

export const Header: React.FC<HeaderProps> = ({ isGmailConnected, gmailEmail, isLaunching, onConnectGmail }) => {
  return (
    <header className="flex justify-between items-end mb-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">LeadFlow AI Orchestrator</h1>
        <p className="text-slate-500">Prime Financial Services • B2B Lead Generation Dashboard</p>
      </div>
      <div className="flex items-center gap-4">
        {!isGmailConnected ? (
          <button 
            onClick={onConnectGmail}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all shadow-sm"
            aria-label="Connect Gmail"
          >
            <Mail className="w-4 h-4 text-red-500" />
            Connect Gmail
          </button>
        ) : (
          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 border border-emerald-100 rounded-xl text-xs font-bold text-emerald-700">
              <Check className="w-4 h-4" />
              Gmail Connected
            </div>
            {gmailEmail && <span className="text-[10px] text-slate-400 font-medium">{gmailEmail}</span>}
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
  );
};
