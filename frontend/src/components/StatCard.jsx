import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

export default function StatCard({ title, value, icon: Icon, iconBg, subtext, to }) {
  const CardContent = (
    <>
      <div className="flex items-start justify-between">
        <div className={`w-12 h-12 rounded-2xl ${iconBg || 'bg-blue-500'} text-white flex items-center justify-center shadow-md shadow-blue-500/10`}>
          <Icon className="w-5 h-5 stroke-[2.2]" />
        </div>
        <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600 transition" />
      </div>

      <div className="mt-6">
        <div className="text-4xl font-extrabold text-slate-900 tracking-tight leading-none">
          {value !== undefined && value !== null ? value : 0}
        </div>
        <div className="text-xs font-bold text-slate-800 mt-2.5">
          {title}
        </div>
        {subtext && (
          <p className="text-[11px] text-slate-400 mt-0.5 font-normal">
            {subtext}
          </p>
        )}
      </div>
    </>
  );

  const containerClasses = "bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm hover:border-slate-300 transition-all duration-200 group flex flex-col justify-between";

  if (to) {
    return (
      <Link to={to} className={containerClasses}>
        {CardContent}
      </Link>
    );
  }

  return (
    <div className={containerClasses}>
      {CardContent}
    </div>
  );
}