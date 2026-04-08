import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  Users, 
  Send, 
  Database, 
  Activity, 
  ChevronLeft, 
  Menu 
} from 'lucide-react';

interface SidebarProps {
  isExpanded: boolean;
  onToggle: () => void;
  currentView: string;
  onViewChange: (view: 'dashboard' | 'leads' | 'campaigns' | 'crm') => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isExpanded, onToggle, currentView, onViewChange }) => {
  const navItems = [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { id: 'leads', icon: Users, label: 'Leads Manager' },
    { id: 'campaigns', icon: Send, label: 'Campaigns' },
    { id: 'crm', icon: Database, label: 'CRM Database' },
  ];

  return (
    <motion.nav 
      initial={false}
      animate={{ width: isExpanded ? 240 : 80 }}
      className="fixed left-0 top-0 h-full bg-white border-r border-slate-200 flex flex-col py-8 z-50 overflow-hidden"
    >
      <div className="flex items-center px-4 mb-10 overflow-hidden">
        <div className="min-w-[48px] w-12 h-12 bg-emerald-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-emerald-200 shrink-0">
          <Activity className="w-6 h-6" />
        </div>
        <AnimatePresence>
          {isExpanded && (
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
        {navItems.map((item) => (
          <button 
            key={item.id}
            onClick={() => onViewChange(item.id)}
            className={`flex items-center p-3 rounded-xl transition-all group relative ${currentView === item.id ? 'text-emerald-600 bg-emerald-50' : 'text-slate-400 hover:text-emerald-500 hover:bg-emerald-50'}`}
            aria-label={item.label}
          >
            <item.icon className="w-6 h-6 shrink-0" />
            <AnimatePresence>
              {isExpanded && (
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
            {!isExpanded && (
              <div className="absolute left-full ml-4 px-2 py-1 bg-slate-800 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-[100]">
                {item.label}
              </div>
            )}
          </button>
        ))}
      </div>

      <div className="px-3 mt-auto">
        <button 
          onClick={onToggle}
          className="w-full flex items-center p-3 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-xl transition-all group relative"
          aria-label={isExpanded ? "Collapse Sidebar" : "Expand Sidebar"}
        >
          {isExpanded ? <ChevronLeft className="w-6 h-6 shrink-0" /> : <Menu className="w-6 h-6 shrink-0" />}
          <AnimatePresence>
            {isExpanded && (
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
  );
};
