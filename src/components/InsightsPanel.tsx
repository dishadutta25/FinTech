import React from 'react';
import { BillItem } from '../types';
import { BarChart3, TrendingUp, Wallet, Utensils } from 'lucide-react';

interface InsightsProps {
  items: BillItem[];
}

export const InsightsPanel: React.FC<InsightsProps> = ({ items }) => {
  const total = items.reduce((acc, i) => acc + i.price * i.quantity, 0);
  const avg = total / (items.length || 1);
  const mostExpensive = items.reduce((prev, current) => (prev.price * prev.quantity > current.price * current.quantity) ? prev : current, items[0]);
  
  const categoriesMap = items.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + (item.price * item.quantity);
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="bg-white border-4 border-slate-900 p-6 shadow-[8px_8px_0px_0px_rgba(245,158,11,1)]">
      <h3 className="text-[10px] font-black uppercase tracking-[0.2em] mb-6 text-amber-500 flex items-center gap-2">
        <BarChart3 size={14} /> Receipt Insights
      </h3>

      <div className="grid grid-cols-2 gap-4">
        <div className="p-4 bg-slate-50 border-2 border-slate-100 rounded">
          <p className="text-[8px] font-black uppercase text-slate-400 mb-1">Most Expensive</p>
          <p className="text-sm font-black text-slate-900 truncate">{mostExpensive?.name}</p>
          <p className="text-xs font-mono font-bold text-amber-600">₹{mostExpensive?.price * mostExpensive?.quantity}</p>
        </div>
        
        <div className="p-4 bg-slate-50 border-2 border-slate-100 rounded">
          <p className="text-[8px] font-black uppercase text-slate-400 mb-1">Average Item</p>
          <p className="text-sm font-black text-slate-900">Cost/Type</p>
          <p className="text-xs font-mono font-bold text-amber-600">₹{avg.toFixed(0)}</p>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {(Object.entries(categoriesMap) as [string, number][]).map(([cat, val]) => (
          <div key={cat} className="space-y-1">
            <div className="flex justify-between text-[8px] font-black uppercase">
              <span className="text-slate-400">{cat}</span>
              <span>₹{val.toFixed(0)}</span>
            </div>
            <div className="h-1.5 bg-slate-100 w-full overflow-hidden rounded-full">
               <div 
                 className={`h-full ${cat === 'food' ? 'bg-orange-400' : cat === 'drink' ? 'bg-blue-400' : 'bg-pink-400'}`}
                 style={{ width: `${(val / total) * 100}%` }}
               />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
