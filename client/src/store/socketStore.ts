import { create } from 'zustand';
import type { Socket } from 'socket.io-client';

interface SocketState {
  socket: Socket | null;
  isConnected: boolean;
  onlineCount: number;
  setSocket: (socket: Socket | null) => void;
  setOnlineCount: (count: number) => void;
  connect: (token: string) => Promise<void>;   // CHANGED: was => void
  disconnect: () => void;
}

const socketUrl = import.meta.env.VITE_BACKEND_API || undefined;

export const useSocketStore = create<SocketState>((set, get) => ({
  socket: null,
  isConnected: false,
  onlineCount: 0,
  setSocket: (socket) => set({ socket }),
  setOnlineCount: (count) => set({ onlineCount: count }),

  connect: async (token: string) => {         
    const { socket: existingSocket, isConnected } = get();
    if (existingSocket || isConnected) return;

    // io loaded  on demand.
    // This is what keeps socket.io out of the first download.
    const { io } = await import('socket.io-client');
    if (get().socket) return;

    const socket = io(socketUrl, {
      path: "/socket.io/",
      auth: { token },
    });

    socket.on('connect', () => {
      set({ isConnected: true });
    });

    socket.on('disconnect', () => {
      set({ isConnected: false });
    });

    set({ socket });
  },

  disconnect: () => {
    const { socket } = get();
    if (socket) {
      socket.disconnect();
    }
    set({ socket: null, isConnected: false });
  },
}));