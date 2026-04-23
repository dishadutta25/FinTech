import React from 'react';
import { User, BillItem } from '../types';

interface UserSummaryProps {
  users: User[];
  items: BillItem[];
  totals: Record<string, { subtotal: number; tax: number; tip: number; total: number }>;
}

export function UserSummary({ users, items, totals }: UserSummaryProps) {
  return (
    <div className="bg-white border-4 border-slate-900 p-8 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)]">
      <h3 className="text-[10px] font-black uppercase tracking-[0.2em] mb-8 border-b-2 border-slate-900 pb-3">Diner Status</h3>
      <div className="space-y-10">
        {users.length === 0 ? (
          <p className="text-[10px] font-bold text-slate-400 uppercase text-center py-4">Waiting for users...</p>
        ) : (
          users.map(user => {
            const userTotal = totals[user.id] || { subtotal: 0, tax: 0, tip: 0, total: 0 };
            const userOrders = items.filter(i => i.claims.some(c => c.userId === user.id));
            
            return (
              <div 
                key={user.id}
                className="flex flex-col border-l-4 pl-5 transition-all"
                style={{ borderLeftColor: user.color }}
              >
                <div className="flex justify-between items-center mb-2">
                  <div className="text-[11px] font-black uppercase text-slate-900 tracking-wider">
                    {user.name}
                  </div>
                  <div className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${userTotal.total > 0 ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
                    ₹{userTotal.total.toFixed(0)}
                  </div>
                </div>
                
                <div className="flex flex-wrap gap-1">
                  {userOrders.length > 0 ? (
                    userOrders.map(item => (
                      <span key={item.id} className="text-[8px] font-bold uppercase bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded flex items-center gap-1">
                        {item.name} <span className="opacity-50 font-mono">₹{item.claims.find(c => c.userId === user.id)?.amount}</span>
                      </span>
                    ))
                  ) : (
                    <span className="text-[8px] italic text-slate-400 uppercase">No items claimed yet...</span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
