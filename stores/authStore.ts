import { create } from "zustand";

interface User {
  id: string;
  email: string;
  displayName: string;
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  login: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  updateDisplayName: (name: string) => void;
}

// Simple in-memory auth store for development
// Note: User will be logged out when app restarts
export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  isLoading: false,

  login: async (email: string) => {
    set({ isLoading: true });
    
    // Simple dev auth - create user from email
    const displayName = email.split("@")[0];
    const user: User = {
      id: `dev_${Date.now()}`,
      email,
      displayName,
    };
    
    set({ user, isLoading: false });
  },

  logout: async () => {
    set({ user: null });
  },

  updateDisplayName: (name: string) => {
    const user = get().user;
    if (user) {
      set({ user: { ...user, displayName: name } });
    }
  },
}));
