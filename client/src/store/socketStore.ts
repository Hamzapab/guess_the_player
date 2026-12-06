import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';

interface SocketState {
  socket: Socket | null;
  isConnected: boolean;
  onlineCount: number;
  setSocket: (socket: Socket | null) => void;
  setOnlineCount: (count: number) => void;
  connect: (token: string) => void;   // accept token from outside
  disconnect: () => void;
}

const socketUrl = import.meta.env.VITE_BACKEND_API || undefined;

export const useSocketStore = create<SocketState>((set, get) => ({
  socket: null,
  isConnected: false,
  onlineCount: 0, 
  setSocket: (socket) => set({ socket }),
  setOnlineCount: (count) => set({ onlineCount: count }),

  connect: (token: string) => {
    const { socket: existingSocket, isConnected } = get();
    if (existingSocket || isConnected) return;

    const socket = io(socketUrl, {
      path: "/socket.io/",
      auth: { token },
    });

    socket.on('connect', () => {
      // console.log('Socket connected:', socket.id);
      set({ isConnected: true });
    });

    socket.on('disconnect', () => {
      // console.log('Socket disconnected');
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
