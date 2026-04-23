import React from 'react';
import { User, BillItem } from '../types';
import { Crown, Sparkles, TrendingDown, Coffee, Pizza, Beer } from 'lucide-react';

interface GamificationProps {
  users: User[];
  items: BillItem[];
  userBreakdowns: Record<string, { total: number }>;
  groupName: string | null;
}

export const Gamification: React.FC<GamificationProps> = ({ users, items, userBreakdowns, groupName }) => {
  const sortedBySpending = [...users].sort((a, b) => (userBreakdowns[b.id]?.total || 0) - (userBreakdowns[a.id]?.total || 0));
  
  const getBadges = (user: User) => {
    const badges = [];
    const stats = userBreakdowns[user.id] || { total: 0 };
    
    // Chill Falcon special badge if the name matches
    if (user.name.toLowerCase().includes('chill') && user.name.toLowerCase().includes('falcon')) {
        badges.push({ icon: <Crown size={10} />, label: 'Alpha Falcon', color: 'bg-black text-white' });
    }

    // Big Spender
    if (stats.total > 1000) badges.push({ icon: <Crown size={10} />, label: 'Big Spender', color: 'bg-yellow-100 text-yellow-700' });
    
    // Category specific
    const userClaims = items.filter(i => i.claims.some(c => c.userId === user.id));
    const categories = userClaims.map(i => i.category);
    
    if (categories.filter(c => c === 'drink').length >= 3) badges.push({ icon: <Beer size={10} />, label: 'Hydrated', color: 'bg-blue-100 text-blue-700' });
    if (categories.filter(c => c === 'food').length >= 4) badges.push({ icon: <Pizza size={10} />, label: 'Feaster', color: 'bg-red-100 text-red-700' });
    
    // Quickest claimer
    if (userClaims.length > 0 && Math.min(...userClaims.map(i => i.expirySeconds || 999)) > 110) {
        badges.push({ icon: <Sparkles size={10} />, label: 'Fast Fingers', color: 'bg-purple-100 text-purple-700' });
    }

    return badges;
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-900 border-4 border-slate-900 p-6 shadow-[8px_8px_0px_0px_rgba(79,70,229,1)]">
        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] mb-6 text-indigo-400 flex flex-col gap-1">
            <span className="flex items-center gap-2 px-2 py-1 bg-white/10 rounded-sm w-fit mb-2">
                <Crown size={10} /> Leaders of {groupName || 'this Group'}
            </span>
            <span className="text-[8px] opacity-60">Competing in real-time</span>
        </h3>
        
        <div className="space-y-4">
          {sortedBySpending.slice(0, 3).map((user, idx) => (
            <div key={user.id} className="flex items-center justify-between text-white border-b border-white/10 pb-3 last:border-0 h-14">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-[10px] bg-white text-slate-900`}>
                  #{idx + 1}
                </div>
                <div>
                  <div className="text-xs font-black uppercase">{user.name}</div>
                  <div className="flex gap-1 mt-1">
                    {getBadges(user).map((badge, bIdx) => (
                      <span key={bIdx} className={`px-1 py-0.5 rounded-[2px] text-[7px] font-black uppercase flex items-center gap-0.5 ${badge.color}`}>
                        {badge.icon} {badge.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="font-mono font-black text-indigo-400 leading-none">
                ₹{(userBreakdowns[user.id]?.total || 0).toFixed(0)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
