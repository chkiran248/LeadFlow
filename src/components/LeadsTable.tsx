import React from 'react';
import { Stethoscope, ChevronRight } from 'lucide-react';
import { Lead } from '../types';

interface LeadsTableProps {
  leads: Lead[];
  onSelectLead: (lead: Lead) => void;
}

export const LeadsTable: React.FC<LeadsTableProps> = ({ leads, onSelectLead }) => {
  return (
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
                      <p className="text-[10px] text-slate-400 truncate max-w-[200px]">{lead.address}</p>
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
                    onClick={() => onSelectLead(lead)}
                    className="p-2 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-lg transition-all"
                    aria-label={`View details for ${lead.name}`}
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
  );
};
