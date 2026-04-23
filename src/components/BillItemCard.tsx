import React, { useState } from 'react';
import { Lock as LockIcon, Unlock as UnlockIcon, User as UserIcon, Plus, Minus, TriangleAlert } from 'lucide-react';
import { BillItem, User } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface BillItemCardProps {
  item: BillItem;
  users: User[];
  isMe: boolean;
  onClaim: (amount?: number) => void;
  onUnclaim: () => void;
  onLock: () => void;
  onUpdateQuantity: (id: string, qty: number) => void;
  currentUserId: string;
}

export const BillItemCard: React.FC<BillItemCardProps> = ({ item, users, isMe, onClaim, onUnclaim, onLock, onUpdateQuantity, currentUserId }) => {
  const [showInput, setShowInput] = useState(false);
  const [customAmount, setCustomAmount] = useState('');

  const totalValue = item.price * item.quantity;
  const claimedTotal = item.claims.reduce((acc, c) => acc + c.amount, 0);
  const remainingValue = Math.max(0, totalValue - claimedTotal);
  
  const myClaim = item.claims.find(c => c.userId === currentUserId);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className={`
        relative grid grid-cols-12 p-5 items-center transition-all border-b-2 border-slate-100
        ${item.status === 'locked' ? 'bg-slate-50 opacity-60' : 'bg-white hover:bg-indigo-50/20'}
      `}
    >
      {/* Category Indicator */}
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${
        item.category === 'food' ? 'bg-orange-400' : 
        item.category === 'drink' ? 'bg-blue-400' : 'bg-pink-400'
      }`} title={item.category} />

      <div className="col-span-6 flex flex-col pr-4">
        <div className="flex items-center gap-2">
          <span className={`text-base font-black tracking-tight ${item.status === 'locked' ? 'line-through text-slate-400' : 'text-slate-900'}`}>
            {item.name}
          </span>
          <div className="flex items-center gap-1">
             <button 
               onClick={(e) => { e.stopPropagation(); onUpdateQuantity(item.id, item.quantity - 1); }}
               disabled={item.status === 'locked'}
               className="w-5 h-5 flex items-center justify-center bg-slate-100 border border-slate-200 text-slate-500 rounded hover:bg-slate-200 disabled:opacity-50"
             >
               <Minus size={10} />
             </button>
             <span className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 text-slate-500 text-[10px] font-black rounded uppercase">
              {item.quantity}x
             </span>
             <button 
               onClick={(e) => { e.stopPropagation(); onUpdateQuantity(item.id, item.quantity + 1); }}
               disabled={item.status === 'locked'}
               className="w-5 h-5 flex items-center justify-center bg-slate-100 border border-slate-200 text-slate-500 rounded hover:bg-slate-200 disabled:opacity-50"
             >
               <Plus size={10} />
             </button>
          </div>
        </div>
        
        {/* Claimed Avatars */}
        <div className="flex -space-x-2 mt-2">
          {item.claims.map(claim => {
            const user = users.find(u => u.id === claim.userId);
            return (
              <div 
                key={claim.userId}
                className="w-6 h-6 rounded-full border-2 border-white flex items-center justify-center text-[8px] font-black text-white shadow-sm"
                style={{ backgroundColor: user?.color || '#333' }}
                title={`${user?.name || 'User'}: ₹${claim.amount}`}
              >
                {user?.name.slice(0, 2)}
              </div>
            );
          })}
          {item.status === 'unclaimed' && remainingValue > 0 && item.expirySeconds && item.expirySeconds < 30 && (
            <div className="ml-4 flex items-center gap-1 text-red-500 text-[9px] font-black uppercase animate-pulse">
                <TriangleAlert size={10} />
                Expires in {item.expirySeconds}s
            </div>
          )}
        </div>
      </div>

      <div className="col-span-2 text-right">
        <div className="font-mono font-black text-slate-900">₹{totalValue}</div>
        <div className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">₹{item.price}/ea</div>
      </div>

      <div className="col-span-4 pl-6 relative">
        <AnimatePresence mode="wait">
          {item.status === 'locked' ? (
            <motion.div 
               key="locked"
               initial={{ opacity: 0 }} animate={{ opacity: 1 }}
               className="w-full py-2 bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest text-center rounded flex items-center justify-center gap-2"
            >
               <LockIcon size={12} /> Locked
            </motion.div>
          ) : (
            <div className="space-y-2">
              {!myClaim ? (
                <div className="flex gap-1">
                   <button
                    onClick={() => onClaim()}
                    className="flex-1 py-2 bg-indigo-600 text-white text-[10px] font-black uppercase rounded hover:bg-indigo-700 transition-all shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]"
                  >
                    Full
                  </button>
                  <button
                    onClick={() => setShowInput(!showInput)}
                    className="px-3 py-2 border-2 border-slate-900 text-slate-900 text-[10px] font-black uppercase rounded hover:bg-slate-100 transition-all"
                  >
                    Split
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-1">
                    <div className="w-full py-1.5 bg-green-500 text-white text-[9px] font-black uppercase text-center rounded flex items-center justify-center gap-1">
                        ₹{myClaim.amount} Claimed
                    </div>
                    <div className="flex gap-1">
                        <button onClick={onUnclaim} className="flex-1 py-1 border-2 border-slate-900 text-slate-900 text-[8px] font-black uppercase rounded">Undo</button>
                        <button onClick={onLock} className="flex-1 py-1 bg-slate-900 text-white text-[8px] font-black uppercase rounded">Lock</button>
                    </div>
                </div>
              )}

              {showInput && !myClaim && (
                <motion.div 
                    initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                    className="absolute top-12 right-0 left-6 z-10 p-3 bg-white border-4 border-slate-900 shadow-xl"
                >
                    <p className="text-[9px] font-bold uppercase mb-2">Partial Amount (₹)</p>
                    <div className="flex gap-2">
                        <input 
                            type="number"
                            value={customAmount}
                            onChange={(e) => setCustomAmount(e.target.value)}
                            className="w-full border-2 border-slate-200 px-2 py-1 text-xs font-mono"
                            placeholder="Amount"
                        />
                        <button 
                            onClick={() => {
                                onClaim(Number(customAmount));
                                setShowInput(false);
                            }}
                            className="bg-indigo-600 text-white px-3 py-1 text-[10px] font-black uppercase"
                        >
                            Add
                        </button>
                    </div>
                </motion.div>
              )}
            </div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
