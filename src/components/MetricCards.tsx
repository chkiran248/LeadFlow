import React from 'react';
import { motion } from 'motion/react';
import { Users, TrendingUp, Calendar } from 'lucide-react';
import { Lead } from '../types';

interface MetricCardsProps {
  leads: Lead[];
}

export const MetricCards: React.FC<MetricCardsProps> = ({ leads }) => {
  const stats = [
    { label: 'Total Leads', value: leads.length, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Active Funnels', value: leads.filter(l => l.status !== 'NEW').length, icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Meetings Booked', value: 0, icon: Calendar, color: 'text-amber-600', bg: 'bg-amber-50' },
  ];

  return (
    <section className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
      {stats.map((stat, i) => (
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
  );
};
