export type ItemStatus = 'unclaimed' | 'claimed' | 'locked';

export interface ItemClaim {
  userId: string;
  amount: number; // Precisely how much this user is paying
  quantity?: number;
  isAutoSplit?: boolean;
}

export interface BillItem {
  id: string;
  name: string;
  price: number; // Base price for 1 unit
  quantity: number; // Total quantity in the bill (e.g., "2x Burger")
  category: 'food' | 'drink' | 'dessert' | 'other';
  claims: ItemClaim[];
  status: ItemStatus;
  suggestedFor?: string; // AI suggestion (userId)
  expirySeconds?: number; // Time limit for ordering
}

export interface User {
  id: string;
  name: string;
  color: string;
  joinedAt: number;
}

export interface AppState {
  groupCode: string | null;
  groupName: string | null;
  items: BillItem[];
  users: User[];
  taxRate: number;
  tipRate: number;
  lastAction?: string;
  history: Array<{ items: BillItem[]; timestamp: number }>; // For Undo
  sessionStartedAt: number;
}

export type SyncMessage = 
  | { type: 'HANDSHAKE_REQUEST'; payload: null; timestamp: number; senderId: string }
  | { type: 'HANDSHAKE_RESPONSE'; payload: AppState; timestamp: number; senderId: string }
  | { type: 'USER_JOIN'; payload: User; timestamp: number; senderId: string }
  | { type: 'UPDATE_STATE'; payload: AppState; timestamp: number; senderId: string };
