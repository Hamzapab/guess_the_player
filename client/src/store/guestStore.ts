import { create } from 'zustand';
import { trackEvent } from '../utils/analytics';

export interface GuestProfile {
  id: string;
  username: string;
  token: string;
  imageUrl?: string;
}

const STORAGE_KEY = 'pitchguess-guest';
const BACKEND_API = import.meta.env.VITE_BACKEND_API;

const loadGuest = (): GuestProfile | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as GuestProfile) : null;
  } catch {
    return null;
  }
};

interface GuestState {
  guest: GuestProfile | null;
  playAsGuest: (username: string) => Promise<GuestProfile>;
  exitGuest: () => void;
}

export const useGuestStore = create<GuestState>((set) => ({
  guest: loadGuest(),

  playAsGuest: async (username: string) => {
    const res = await fetch(`${BACKEND_API}/api/auth/guest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username }),
    });
    if (!res.ok) throw new Error('Guest sign-in failed');
    const data = await res.json();
    const guest: GuestProfile = {
      id: data.id,
      username: data.username,
      token: data.token,
      imageUrl: data.imageUrl,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(guest));
    trackEvent('guest_play');
    set({ guest });
    return guest;
  },

  exitGuest: () => {
    localStorage.removeItem(STORAGE_KEY);
    set({ guest: null });
  },
}));
