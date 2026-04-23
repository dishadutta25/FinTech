import React, { useMemo, useState, useEffect } from 'react';
import { useSplitDash } from './hooks/useSplitDash';
import { ProgressRing } from './components/ProgressRing';
import { BillItemCard } from './components/BillItemCard';
import { UserSummary } from './components/UserSummary';
import { Gamification } from './components/Gamification';
import { InsightsPanel } from './components/InsightsPanel';
import { motion, AnimatePresence } from 'motion/react';
import { RotateCcw, Zap, Plus, Receipt, LogIn, Users, PlusCircle, CheckCircle2, MessageSquare, Send, Heart } from 'lucide-react';
import { SYNC_CHANNEL } from './constants';

function FeedbackForm() {
  const [feedback, setFeedback] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedback.trim()) return;
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setFeedback('');
      setRating(0);
    }, 5000);
  };

  return (
    <div className="bg-white border-4 border-slate-900 p-8 shadow-[12px_12px_0px_0px_rgba(244,63,94,1)]">
      <div className="flex items-center justify-between mb-8 border-b-4 border-slate-900 pb-4">
        <h3 className="text-2xl font-black uppercase tracking-tighter italic flex items-center gap-3">
            <MessageSquare className="text-rose-500" size={28} /> 
            Team Feedback
        </h3>
        <span className="text-[8px] font-black uppercase text-slate-400 tracking-[0.2em]">SplitDash V2.1</span>
      </div>
      
      {submitted ? (
        <motion.div 
            initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            className="flex flex-col items-center justify-center py-12 text-center bg-rose-50 border-4 border-rose-500 border-dashed"
        >
            <motion.div 
                animate={{ scale: [1, 1.2, 1], rotate: [0, 10, -10, 0] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="w-20 h-20 bg-rose-500 rounded-full flex items-center justify-center text-white mb-6 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]"
            >
                <Heart size={40} fill="currentColor" />
            </motion.div>
            <p className="text-xl font-black uppercase tracking-tight text-slate-900">Sweet Feedback Received!</p>
            <p className="text-[10px] font-bold text-rose-600 mt-2 italic uppercase border-b-2 border-rose-200">Disha Dutta will review this soon.</p>
        </motion.div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-8">
          <div>
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-4">How was the experience?</label>
            <div className="flex gap-3">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setRating(star)}
                  className={`w-12 h-12 border-4 border-slate-900 flex items-center justify-center transition-all relative overflow-hidden group
                    ${(hoverRating || rating) >= star ? 'bg-yellow-400 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] translate-x-[-2px] translate-y-[-2px]' : 'bg-white'}
                  `}
                >
                  <span className={`font-black text-lg transition-colors ${ (hoverRating || rating) >= star ? 'text-slate-900' : 'text-slate-200'}`}>
                    {star}
                  </span>
                  {(hoverRating || rating) >= star && (
                      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute inset-0 bg-yellow-400 -z-10" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div>
             <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-4">Details (Suggestions / Bugs)</label>
             <textarea 
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Ex: The auto-split logic for 3 people was slightly off..."
                className="w-full border-4 border-slate-900 p-5 min-h-[140px] font-bold text-sm focus:bg-rose-50 outline-none resize-none transition-colors shadow-inner"
             />
          </div>

          <button 
            type="submit"
            disabled={!feedback.trim() || rating === 0}
            className="w-full py-5 bg-slate-900 text-white font-black uppercase tracking-[0.2em] text-xs flex items-center justify-center gap-3 shadow-[6px_6px_0px_0px_rgba(244,63,94,1)] hover:translate-x-1 hover:-translate-y-1 transition-all disabled:opacity-30 active:translate-x-0 active:translate-y-0 active:shadow-none"
          >
            <Send size={18} /> Send to Disha
          </button>
        </form>
      )}
    </div>
  );
}

export default function App() {
  const dash = useSplitDash();
  const [isScanning, setIsScanning] = useState(false);
  const [view, setView] = useState<'gateway' | 'create' | 'join'>('gateway');
  const [nameInput, setNameInput] = useState('');
  const [codeInput, setCodeInput] = useState('');
  
  if (!dash || !dash.state || !dash.currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
        <div className="font-black uppercase tracking-widest animate-pulse">Initializing Session...</div>
      </div>
    );
  }

  const { currentUser, state, claimItem, unclaimItem, lockItem, undo, autoSplit, updateQuantity, addItem, createGroup, joinGroup } = dash;

  // Global hack for quick access in components
  useEffect(() => {
    (window as any).updateQuantity = updateQuantity;
  }, [updateQuantity]);

  const totals = useMemo(() => {
    try {
      const userBreakdowns: Record<string, { subtotal: number; tax: number; tip: number; total: number }> = {};
      let totalSubtotal = 0;

      const items = state.items || [];
      items.forEach(item => {
        totalSubtotal += (item.price * item.quantity);
        item.claims.forEach(claim => {
           if (!userBreakdowns[claim.userId]) {
             userBreakdowns[claim.userId] = { subtotal: 0, tax: 0, tip: 0, total: 0 };
           }
           userBreakdowns[claim.userId].subtotal += claim.amount;
        });
      });

      const taxAmount = totalSubtotal * (state.taxRate || 0);
      const tipAmount = totalSubtotal * (state.tipRate || 0);

      Object.keys(userBreakdowns).forEach(uid => {
        const sub = userBreakdowns[uid].subtotal;
        const proportion = totalSubtotal === 0 ? 0 : sub / totalSubtotal;
        userBreakdowns[uid].tax = proportion * taxAmount;
        userBreakdowns[uid].tip = proportion * tipAmount;
        userBreakdowns[uid].total = sub + userBreakdowns[uid].tax + userBreakdowns[uid].tip;
      });

      const settledCount = items.filter(i => i.status === 'locked').length;
      const settledProgress = items.length === 0 ? 0 : settledCount / items.length;

      return {
        userBreakdowns,
        totalSubtotal,
        taxAmount,
        tipAmount,
        grandTotal: totalSubtotal + taxAmount + tipAmount,
        settledProgress
      };
    } catch (e) {
      console.error('Total calculation failed', e);
      return { userBreakdowns: {}, totalSubtotal: 0, taxAmount: 0, tipAmount: 0, grandTotal: 0, settledProgress: 0 };
    }
  }, [state]);

  // If no group is set, show the enrollment gateway
  if (!state.groupCode) {
    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans">
            <motion.div 
                initial={{ scale: 0.95, opacity: 0 }} 
                animate={{ scale: 1, opacity: 1 }}
                className="max-w-md w-full bg-white border-8 border-slate-900 p-10 shadow-[20px_20px_0px_0px_rgba(15,23,42,1)]"
            >
                <div className="text-center mb-10">
                    <h1 className="text-6xl font-black uppercase tracking-tighter italic text-slate-900 leading-none">SplitDash</h1>
                    <p className="text-[10px] font-black tracking-widest text-indigo-600 uppercase mt-2 italic flex items-center justify-center gap-2">
                        <CheckCircle2 size={12} /> Powered by real-time sync
                    </p>
                </div>

                <AnimatePresence mode="wait">
                    {view === 'gateway' && (
                        <motion.div 
                            key="gateway"
                            initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -20, opacity: 0 }}
                            className="space-y-4"
                        >
                            <button 
                                onClick={() => setView('create')}
                                className="w-full flex items-center justify-between p-6 bg-slate-900 text-white border-4 border-slate-900 hover:bg-slate-800 transition-all group"
                            >
                                <div className="text-left">
                                    <p className="text-sm font-black uppercase tracking-widest">Start New Group</p>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase italic">Generate a shareable code</p>
                                </div>
                                <PlusCircle className="group-hover:rotate-90 transition-transform" />
                            </button>
                            <button 
                                onClick={() => setView('join')}
                                className="w-full flex items-center justify-between p-6 bg-white text-slate-900 border-4 border-slate-900 hover:bg-slate-50 transition-all group"
                            >
                                <div className="text-left">
                                    <p className="text-sm font-black uppercase tracking-widest">Join Existing</p>
                                    <p className="text-[10px] text-slate-500 font-bold uppercase italic">Enter your friend's code</p>
                                </div>
                                <LogIn className="group-hover:translate-x-2 transition-transform" />
                            </button>
                        </motion.div>
                    )}

                    {view === 'create' && (
                        <motion.div 
                            key="create"
                            initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -20, opacity: 0 }}
                            className="space-y-6"
                        >
                            <div>
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Group Name</label>
                                <input 
                                    autoFocus
                                    type="text"
                                    value={nameInput}
                                    onChange={(e) => setNameInput(e.target.value)}
                                    placeholder="e.g. Weekend Brunch"
                                    className="w-full border-4 border-slate-900 p-4 font-black uppercase focus:bg-indigo-50 outline-none"
                                />
                            </div>
                            <div className="flex gap-4">
                                <button onClick={() => setView('gateway')} className="flex-1 py-4 border-4 border-slate-900 font-black uppercase text-xs tracking-widest">Back</button>
                                <button 
                                    onClick={() => nameInput && createGroup(nameInput)}
                                    className="flex-[2] py-4 bg-slate-900 text-white font-black uppercase text-xs tracking-widest shadow-[4px_4px_0px_0px_rgba(79,70,229,1)]"
                                >
                                    Register Group
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {view === 'join' && (
                        <motion.div 
                            key="join"
                            initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -20, opacity: 0 }}
                            className="space-y-6"
                        >
                            <div>
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Group Access Code</label>
                                <input 
                                    autoFocus
                                    type="text"
                                    value={codeInput}
                                    onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                                    placeholder="e.g. AX7B2R"
                                    className="w-full border-4 border-slate-900 p-4 font-mono font-black text-2xl uppercase focus:bg-indigo-50 outline-none"
                                />
                            </div>
                            <div className="flex gap-4">
                                <button onClick={() => setView('gateway')} className="flex-1 py-4 border-4 border-slate-900 font-black uppercase text-xs tracking-widest">Back</button>
                                <button 
                                    onClick={() => codeInput && joinGroup(codeInput)}
                                    className="flex-[2] py-4 bg-slate-900 text-white font-black uppercase text-xs tracking-widest shadow-[4px_4px_0px_0px_rgba(79,70,229,1)]"
                                >
                                    Sync Now
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <div className="mt-10 pt-6 border-t-2 border-slate-100 text-center">
                    <p className="text-[8px] font-bold uppercase text-slate-300 italic tracking-[0.3em]">Produced by Disha Dutta</p>
                </div>
            </motion.div>
        </div>
    );
  }

  const simulateReceiptScan = () => {
    setIsScanning(true);
    setTimeout(() => setIsScanning(false), 1500);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans p-6 md:px-12 md:py-10">
      <header className="flex flex-col md:flex-row justify-between items-end mb-12 border-b-8 border-slate-900 pb-10 max-w-7xl mx-auto w-full">
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <h1 className="text-6xl md:text-8xl font-black tracking-tighter leading-none uppercase italic text-slate-900">SplitDash</h1>
            <div className="bg-slate-900 text-white px-3 py-1 font-black text-[10px] uppercase -rotate-6 mt-4">V2.1 GROUP</div>
          </div>
          <div className="flex items-center gap-3">
             <p className="text-[10px] font-black tracking-widest text-slate-500 uppercase italic">
                {state.groupName} // Code: <span className="text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded ml-1">{state.groupCode}</span>
             </p>
          </div>
        </div>
        
        <div className="flex flex-col items-end gap-4 mt-6 md:mt-0 px-2">
          <div className="flex -space-x-4">
            {state.users.map((u, i) => (
              <div 
                key={u.id} 
                className="w-12 h-12 rounded-full border-4 border-slate-50 flex items-center justify-center text-xs font-black text-white uppercase shadow-xl hover:-translate-y-2 transition-transform cursor-pointer"
                style={{ backgroundColor: u.color, zIndex: 10 - i }}
                title={u.name}
              >
                {u.name.slice(0, 2)}
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <span className="px-3 py-1.5 bg-green-100 text-green-700 text-[10px] font-black uppercase tracking-tighter rounded border-2 border-green-300 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                {state.users.length} Active in {state.groupName}
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-8 space-y-8">
          <div className="flex items-center justify-between">
            <h2 className="text-4xl font-black uppercase tracking-tight italic flex items-center gap-4 text-slate-900">
                <Receipt className="text-indigo-600" size={32} />
                Orders
            </h2>
            <div className="flex items-center gap-3">
              <button 
                onClick={() => {
                  const name = prompt('Item Name?');
                  const price = prompt('Price?');
                  if (name && price) {
                    addItem({
                      id: Math.random().toString(36).substr(2, 9),
                      name,
                      price: Number(price),
                      quantity: 1,
                      category: 'food',
                      claims: [],
                      status: 'unclaimed',
                      expirySeconds: 120
                    });
                  }
                }}
                className="px-6 py-3 bg-slate-900 text-white font-black uppercase text-xs tracking-widest flex items-center gap-2 border-4 border-slate-900 shadow-[4px_4px_0px_0px_rgba(79,70,229,1)] active:shadow-none"
              >
                <Plus size={16} /> New Item
              </button>
              <button onClick={undo} className="p-3 bg-white border-4 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:shadow-none transition-all"><RotateCcw size={18} /></button>
              <button onClick={autoSplit} className="px-6 py-3 bg-yellow-400 text-slate-900 font-black uppercase text-xs tracking-widest flex items-center gap-2 border-4 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:shadow-none"><Zap size={16} /> Auto-Split</button>
              <button onClick={simulateReceiptScan} disabled={isScanning} className="px-6 py-3 bg-indigo-600 text-white font-black uppercase text-xs tracking-widest flex items-center gap-2 border-4 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:shadow-none disabled:opacity-50"><Plus size={16} /> {isScanning ? 'Scanning...' : 'Quantity All'}</button>
            </div>
          </div>

          <div className="bg-white border-4 border-slate-900 shadow-[12px_12px_0px_0px_rgba(15,23,42,1)] overflow-hidden">
            <div className="grid grid-cols-12 bg-slate-900 text-white p-5 text-[10px] font-black uppercase tracking-[0.2em]">
              <div className="col-span-6">Item Description & Qty</div>
              <div className="col-span-2 text-right">Total Price</div>
              <div className="col-span-4 text-center">Stakeholders</div>
            </div>

            <div className="divide-y-4 divide-slate-900/5">
              {state.items.map(item => (
                <BillItemCard
                  key={item.id}
                  item={item}
                  users={state.users}
                  isMe={item.claims.some(c => c.userId === currentUser.id)}
                  currentUserId={currentUser.id}
                  onClaim={(amount) => claimItem(item.id, amount)}
                  onUnclaim={() => unclaimItem(item.id)}
                  onLock={() => lockItem(item.id)}
                  onUpdateQuantity={updateQuantity}
                />
              ))}
            </div>
          </div>

          <div className="p-10 bg-slate-900 border-4 border-slate-900 text-white shadow-[12px_12px_0px_0px_rgba(79,70,229,1)]">
             <div className="grid grid-cols-1 md:grid-cols-3 gap-10 mb-10">
                <div className="space-y-4">
                  <div className="text-[11px] font-black uppercase tracking-widest text-slate-400">Total Subtotal</div>
                  <div className="text-4xl font-mono font-black">₹{totals.totalSubtotal.toFixed(0)}</div>
                </div>
                <div className="space-y-4">
                  <div className="text-[11px] font-black uppercase tracking-widest text-slate-400">GST ({(state.taxRate * 100).toFixed(0)}%)</div>
                  <div className="text-4xl font-mono font-black text-green-400">₹{totals.taxAmount.toFixed(0)}</div>
                </div>
                <div className="space-y-4">
                  <div className="text-[11px] font-black uppercase tracking-widest text-slate-400">Service Fee ({(state.tipRate * 100).toFixed(0)}%)</div>
                  <div className="text-4xl font-mono font-black text-green-400">₹{totals.tipAmount.toFixed(0)}</div>
                </div>
             </div>
             <div className="border-t-8 border-indigo-600/30 pt-8 flex items-center justify-between">
                <span className="text-xl font-black uppercase tracking-widest text-indigo-500">Group Total Owed</span>
                <span className="text-8xl font-mono font-black text-white">₹{totals.grandTotal.toFixed(0)}</span>
             </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-12">
          <div className="bg-slate-900 text-white p-10 border-4 border-slate-900 shadow-[10px_10px_0px_0px_rgba(244,63,94,1)]">
            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] mb-8 text-rose-400">Settled Share</h3>
            <div className="flex items-center gap-10">
              <ProgressRing progress={totals.settledProgress} />
              <div>
                <p className="text-5xl font-black leading-none italic">₹{(totals.grandTotal * totals.settledProgress).toFixed(0)}</p>
                <p className="text-[10px] uppercase font-bold text-slate-400 mt-3 tracking-widest tracking-[0.2em]">Finalized in Bill</p>
              </div>
            </div>
          </div>

          <Gamification users={state.users} items={state.items} userBreakdowns={totals.userBreakdowns} groupName={state.groupName} />
          
          <div className="bg-white border-4 border-slate-900 p-8 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)]">
            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] mb-8 border-b-2 border-slate-900 pb-3 italic">Breakdown per Person</h3>
            <div className="space-y-8">
              {state.users.map(user => {
                const b = totals.userBreakdowns[user.id] || { subtotal: 0, tax: 0, tip: 0, total: 0 };
                return (
                  <div key={user.id} className="border-l-4 pl-4" style={{ borderLeftColor: user.color }}>
                    <div className="flex justify-between items-center mb-1">
                        <span className="text-[10px] font-black uppercase">{user.name}</span>
                        <span className="text-xs font-black">₹{b.total.toFixed(0)}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-[8px] font-bold uppercase text-slate-400">
                        <div>Sub: ₹{b.subtotal.toFixed(0)}</div>
                        <div>GST: ₹{b.tax.toFixed(0)}</div>
                        <div>SVC: ₹{b.tip.toFixed(0)}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <UserSummary 
            users={state.users || []} 
            items={state.items}
            totals={totals.userBreakdowns} 
          />

          <InsightsPanel items={state.items} />

          <FeedbackForm />
        </div>
      </main>

      <footer className="max-w-7xl mx-auto mt-24 py-12 border-t-4 border-slate-900 flex justify-between items-center uppercase font-black text-[10px] text-slate-400 tracking-widest italic">
        <div>Sync ID: {SYNC_CHANNEL}</div>
        <div className="flex flex-col items-end gap-1">
            <div className="bg-yellow-300 text-slate-900 px-4 py-2 border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">Production Verified SplitDash V2.1</div>
            <span className="text-[8px] font-black text-indigo-600 block text-right mt-2 uppercase tracking-[0.5em]">Produced by Disha Dutta</span>
        </div>
      </footer>
    </div>
  );
}
