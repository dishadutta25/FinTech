import { useEffect, useReducer, useRef, useState, useCallback } from 'react';
import { AppState, BillItem, SyncMessage, User, ItemClaim } from '../types';
import { INITIAL_ITEMS, SYNC_CHANNEL, STORAGE_KEY, generateUser, ORDER_TIMEOUT_SEC } from '../constants';

type Action =
  | { type: 'SET_STATE'; payload: AppState }
  | { type: 'SET_GROUP'; payload: { code: string; name: string } }
  | { type: 'UPSERT_USER'; payload: User }
  | { type: 'UPDATE_QUANTITY'; payload: { itemId: string; quantity: number } }
  | { type: 'CLAIM_ITEM'; payload: { itemId: string; userId: string; amount?: number; isAutoSplit?: boolean } }
  | { type: 'UNCLAIM_ITEM'; payload: { itemId: string; userId: string } }
  | { type: 'LOCK_ITEM'; payload: { itemId: string } }
  | { type: 'ADD_ITEM'; payload: BillItem }
  | { type: 'UNDO' }
  | { type: 'AUTO_SPLIT' }
  | { type: 'TICK' };

const MAX_HISTORY = 10;

const initialState: AppState = {
  groupCode: null,
  groupName: null,
  items: INITIAL_ITEMS.map(item => ({ ...item, expirySeconds: ORDER_TIMEOUT_SEC })),
  users: [],
  taxRate: 0.05, // Updated GST to 5%
  tipRate: 0.02, // Updated Service fee to 2%
  history: [],
  sessionStartedAt: Date.now(),
};

function precision(val: number) {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

function reducer(state: AppState, action: Action): AppState {
  const saveHistory = (newState: AppState): AppState => {
    const history = [{ items: [...state.items], timestamp: Date.now() }, ...state.history].slice(0, MAX_HISTORY);
    return { ...newState, history };
  };

  switch (action.type) {
    case 'SET_STATE':
      return { ...action.payload };
    
    case 'SET_GROUP':
      return { ...state, groupCode: action.payload.code, groupName: action.payload.name };

    case 'UPSERT_USER': {
      const exists = state.users.find(u => u.id === action.payload.id);
      if (exists) return state;
      return { ...state, users: [...state.users, action.payload] };
    }

    case 'UPDATE_QUANTITY': {
      const newItems = state.items.map(item => {
        if (item.id !== action.payload.itemId) return item;
        return { ...item, quantity: Math.max(1, action.payload.quantity), status: 'unclaimed' as const, claims: [] };
      });
      return saveHistory({ ...state, items: newItems });
    }

    case 'CLAIM_ITEM': {
      const itemIndex = state.items.findIndex(i => i.id === action.payload.itemId);
      if (itemIndex === -1) return state;
      
      const item = state.items[itemIndex];
      if (item.status === 'locked') return state;

      const totalValue = item.price * item.quantity;
      const claimedTotal = item.claims.reduce((acc, c) => acc + c.amount, 0);
      const remaining = precision(totalValue - claimedTotal);
      
      const existingClaim = item.claims.find(c => c.userId === action.payload.userId);
      if (remaining <= 0 && !existingClaim) return state;

      const claimAmount = action.payload.amount ?? (remaining > 0 ? remaining : 0);
      if (claimAmount <= 0) return state;

      const newClaims = [...item.claims];
      const claimIdx = newClaims.findIndex(c => c.userId === action.payload.userId);
      
      if (claimIdx > -1) {
        newClaims[claimIdx] = { ...newClaims[claimIdx], amount: precision(newClaims[claimIdx].amount + claimAmount) };
      } else {
        newClaims.push({ userId: action.payload.userId, amount: claimAmount, isAutoSplit: action.payload.isAutoSplit });
      }

      const totalAfter = newClaims.reduce((acc, c) => acc + c.amount, 0);
      const status = totalAfter >= totalValue ? 'claimed' : 'unclaimed';

      const newItems = [...state.items];
      newItems[itemIndex] = { ...item, claims: newClaims, status, expirySeconds: ORDER_TIMEOUT_SEC };

      return saveHistory({ ...state, items: newItems });
    }

    case 'UNCLAIM_ITEM': {
      const itemIndex = state.items.findIndex(i => i.id === action.payload.itemId);
      if (itemIndex === -1) return state;
      
      const item = state.items[itemIndex];
      const newClaims = item.claims.filter(c => c.userId !== action.payload.userId);
      
      const newItems = [...state.items];
      newItems[itemIndex] = { ...item, claims: newClaims, status: 'unclaimed', expirySeconds: ORDER_TIMEOUT_SEC };

      return saveHistory({ ...state, items: newItems });
    }

    case 'LOCK_ITEM': {
      return saveHistory({
        ...state,
        items: state.items.map(i => i.id === action.payload.itemId ? { ...i, status: 'locked' } : i)
      });
    }

    case 'ADD_ITEM': {
      return saveHistory({
        ...state,
        items: [...state.items, action.payload]
      });
    }

    case 'AUTO_SPLIT': {
      const unclaimedItems = state.items.filter(i => i.status === 'unclaimed');
      if (unclaimedItems.length === 0 || state.users.length === 0) return state;

      const newItems = state.items.map(item => {
        if (item.status !== 'unclaimed') return item;
        
        const totalValue = item.price * item.quantity;
        const currentClaimed = item.claims.reduce((acc, c) => acc + c.amount, 0);
        const remaining = precision(totalValue - currentClaimed);
        
        if (remaining <= 0) return item;

        const perUser = precision(remaining / state.users.length);
        const newClaims = [...item.claims];

        state.users.forEach(user => {
            const idx = newClaims.findIndex(c => c.userId === user.id);
            if (idx > -1) {
                newClaims[idx] = { ...newClaims[idx], amount: precision(newClaims[idx].amount + perUser), isAutoSplit: true };
            } else {
                newClaims.push({ userId: user.id, amount: perUser, isAutoSplit: true });
            }
        });

        return { ...item, claims: newClaims, status: 'claimed' as const };
      });

      return saveHistory({ ...state, items: newItems });
    }

    case 'UNDO': {
      if (state.history.length === 0) return state;
      const [last, ...rest] = state.history;
      return { ...state, items: last.items, history: rest };
    }

    case 'TICK': {
      const newItems = state.items.map(item => {
        if (item.status === 'locked') return item;
        const newExpiry = Math.max(0, (item.expirySeconds || 0) - 1);
        if (newExpiry === 0 && item.claims.length > 0) {
            return { ...item, claims: [], status: 'unclaimed' as const, expirySeconds: ORDER_TIMEOUT_SEC };
        }
        return { ...item, expirySeconds: newExpiry };
      });
      return { ...state, items: newItems };
    }

    default:
      return state;
  }
}

export function useSplitDash() {
  const [currentUser] = useState<User>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_user`);
    if (saved) return JSON.parse(saved);
    const user = generateUser();
    localStorage.setItem(`${STORAGE_KEY}_user`, JSON.stringify(user));
    return user;
  });

  const [state, dispatch] = useReducer(reducer, initialState, (init) => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      // Force update rates if they were stuck on old values in localStorage
      return { ...parsed, taxRate: init.taxRate, tipRate: init.tipRate };
    }
    return init;
  });

  const channelRef = useRef<BroadcastChannel | null>(null);
  const stateRef = useRef<AppState>(state);

  useEffect(() => {
    stateRef.current = state;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const sync = useCallback((newState: AppState) => {
    if (channelRef.current && newState.groupCode) {
      channelRef.current.postMessage({
        type: 'UPDATE_STATE',
        payload: newState,
        timestamp: Date.now(),
        senderId: currentUser.id
      });
    }
  }, [currentUser.id]);

  useEffect(() => {
    const bc = new BroadcastChannel(SYNC_CHANNEL);
    channelRef.current = bc;

    bc.onmessage = (event: MessageEvent<SyncMessage>) => {
      const { type, payload, senderId } = event.data;
      if (senderId === currentUser.id) return;
      
      // Mandatory filtering: Only accept messages if codes match OR it's a handshake
      const currentCode = stateRef.current.groupCode;
      const incomingCode = (payload as any)?.groupCode;

      if (type !== 'HANDSHAKE_REQUEST' && incomingCode !== currentCode) return;

      switch (type) {
        case 'HANDSHAKE_REQUEST':
          // If I have a group session, send my state to help the newcomer
          if (stateRef.current.groupCode) {
             bc.postMessage({ type: 'HANDSHAKE_RESPONSE', payload: stateRef.current, timestamp: Date.now(), senderId: currentUser.id });
          }
          break;
        case 'HANDSHAKE_RESPONSE':
          // Accept full state if it's for my group
          if (payload.groupCode === stateRef.current.groupCode) {
            dispatch({ type: 'SET_STATE', payload });
          }
          break;
        case 'USER_JOIN':
          dispatch({ type: 'UPSERT_USER', payload });
          break;
        case 'UPDATE_STATE':
          // Simple conflict resolution: Higher count of items or later join might win, 
          // but here we just take the latest broadcast for the group
          dispatch({ type: 'SET_STATE', payload });
          break;
      }
    };

    // Initial handshake: "Is anyone else in this group?"
    if (state.groupCode) {
        bc.postMessage({ type: 'HANDSHAKE_REQUEST', payload: null, timestamp: Date.now(), senderId: currentUser.id });
        bc.postMessage({ type: 'USER_JOIN', payload: currentUser, timestamp: Date.now(), senderId: currentUser.id });
        dispatch({ type: 'UPSERT_USER', payload: currentUser });
    }

    const timer = setInterval(() => {
        dispatch({ type: 'TICK' });
    }, 1000);

    return () => {
      bc.close();
      clearInterval(timer);
    };
  }, [currentUser, state.groupCode]);

  useEffect(() => {
    if (state.groupCode) {
        sync(state);
    }
  }, [state, sync]);

  return {
    currentUser,
    state,
    createGroup: (name: string) => {
        const code = Math.random().toString(36).substring(2, 8).toUpperCase();
        dispatch({ type: 'SET_GROUP', payload: { code, name } });
        dispatch({ type: 'UPSERT_USER', payload: currentUser });
    },
    joinGroup: (code: string) => {
        dispatch({ type: 'SET_GROUP', payload: { code, name: 'Joined Group' } });
        dispatch({ type: 'UPSERT_USER', payload: currentUser });
    },
    updateQuantity: (itemId: string, quantity: number) => dispatch({ type: 'UPDATE_QUANTITY', payload: { itemId, quantity } }),
    claimItem: (itemId: string, amount?: number) => dispatch({ type: 'CLAIM_ITEM', payload: { itemId, userId: currentUser.id, amount } }),
    unclaimItem: (itemId: string) => dispatch({ type: 'UNCLAIM_ITEM', payload: { itemId, userId: currentUser.id } }),
    lockItem: (itemId: string) => dispatch({ type: 'LOCK_ITEM', payload: { itemId } }),
    addItem: (item: BillItem) => dispatch({ type: 'ADD_ITEM', payload: item }),
    undo: () => dispatch({ type: 'UNDO' }),
    autoSplit: () => dispatch({ type: 'AUTO_SPLIT' }),
  };
}
