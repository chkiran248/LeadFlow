import React from 'react';
import { Mail, Calendar, RefreshCw, CheckCircle2 } from 'lucide-react';
import Markdown from 'react-markdown';
import { Lead } from '../types';

interface EmailDraftEditorProps {
  selectedLead: Lead;
  emailDraft: { subject: string, body: string } | null;
  isGmailConnected: boolean;
  isSavingDraft: boolean;
  saveSuccess: boolean;
  onSaveDraft: () => void;
}

export const EmailDraftEditor: React.FC<EmailDraftEditorProps> = ({ 
  selectedLead, 
  emailDraft, 
  isGmailConnected, 
  isSavingDraft, 
  saveSuccess,
  onSaveDraft 
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800">AI Content Strategy</h3>
            <p className="text-xs text-slate-400">Targeting: {selectedLead.name}</p>
          </div>
        </div>
        {saveSuccess && (
          <div className="flex items-center gap-2 text-emerald-600 text-xs font-bold bg-emerald-50 px-3 py-1.5 rounded-lg animate-in fade-in slide-in-from-top-2">
            <CheckCircle2 className="w-4 h-4" />
            Draft Saved to Gmail!
          </div>
        )}
      </div>

      <div className="space-y-4">
        {emailDraft ? (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 mb-4">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Subject Line</div>
              <div className="text-sm font-bold text-slate-700">{emailDraft.subject}</div>
            </div>
            <div className="p-6 bg-slate-50 rounded-xl border border-slate-100 min-h-[300px] prose prose-slate prose-sm max-w-none">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Email Body</div>
              <div className="markdown-body">
                <Markdown>{emailDraft.body}</Markdown>
              </div>
            </div>
            
            <div className="mt-8 pt-6 border-t border-slate-100">
              <div className="flex gap-3">
                <button 
                  onClick={onSaveDraft}
                  disabled={!isGmailConnected || isSavingDraft}
                  className={`flex-1 flex items-center justify-center gap-2 px-6 py-4 rounded-xl font-bold transition-all shadow-sm ${
                    isGmailConnected 
                      ? 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-emerald-100' 
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {isSavingDraft ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : saveSuccess ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <Mail className="w-4 h-4" />
                  )}
                  {isGmailConnected ? (saveSuccess ? 'Saved to Drafts' : 'Save to Gmail Drafts') : 'Connect Gmail to Save'}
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
    </div>
  );
};
