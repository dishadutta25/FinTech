import { BillItem, User } from './types';

export const ORDER_TIMEOUT_SEC = 120; // 2 minutes to claim or it resets

export const INITIAL_ITEMS: BillItem[] = [
  { id: '1', name: 'Butter Chicken', price: 450, quantity: 1, category: 'food', claims: [], status: 'unclaimed' },
  { id: '2', name: 'Garlic Naan', price: 60, quantity: 3, category: 'food', claims: [], status: 'unclaimed' },
  { id: '3', name: 'Paneer Tikka', price: 320, quantity: 1, category: 'food', claims: [], status: 'unclaimed' },
  { id: '4', name: 'Kingfisher Blue', price: 180, quantity: 4, category: 'drink', claims: [], status: 'unclaimed' },
  { id: '5', name: 'Masala Dosa', price: 120, quantity: 2, category: 'food', claims: [], status: 'unclaimed' },
  { id: '6', name: 'Gulab Jamun (2pcs)', price: 90, quantity: 2, category: 'dessert', claims: [], status: 'unclaimed' },
  { id: '7', name: 'Mineral Water', price: 30, quantity: 2, category: 'drink', claims: [], status: 'unclaimed' },
  { id: '8', name: 'Chicken Biryani', price: 480, quantity: 1, category: 'food', claims: [], status: 'unclaimed' },
  { id: '9', name: 'Mango Lassi', price: 110, quantity: 1, category: 'drink', claims: [], status: 'unclaimed' },
];

export const COLORS = [
  '#F43F5E', '#10B981', '#3B82F6', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4', '#6366F1'
];

export const ADJECTIVES = ['Hungry', 'Thirsty', 'Vibrant', 'Chill', 'Happy', 'Spice', 'Classic', 'Epic'];
export const NOUNS = ['Panda', 'Tiger', 'Falcon', 'Peacock', 'Ninja', 'Wizard', 'Elephant', 'Dino'];

export const generateUser = (): User => {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const color = COLORS[Math.floor(Math.random() * COLORS.length)];
  const id = (typeof crypto !== 'undefined' && crypto.randomUUID) 
    ? crypto.randomUUID() 
    : Math.random().toString(36).substring(2, 11);
  return {
    id,
    name: `${adj}${noun}`,
    color,
    joinedAt: Date.now()
  };
};

export const SYNC_CHANNEL = 'split_dash_v2_sync';
export const STORAGE_KEY = 'split_dash_session';
