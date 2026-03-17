import { create } from 'zustand';
import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

interface Profile {
  id: string;
  role: 'admin' | 'user';
  full_name: string;
  email: string;
  kyc_status: 'pending' | 'approved' | 'rejected' | 'none';
  is_locked: boolean;
}

interface AuthState {
  user: User | null;
  profile: Profile | null;
  isLoading: boolean;
  setUser: (user: User | null) => void;
  setProfile: (profile: Profile | null) => void;
  fetchProfile: (userId: string) => Promise<void>;
  toggleRole: () => Promise<void>;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  profile: null,
  isLoading: true,
  setUser: (user) => set({ user }),
  setProfile: (profile) => set({ profile }),
  fetchProfile: async (userId) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    
    if (data) {
      set({ profile: data, isLoading: false });
    } else {
      console.error('Error fetching profile:', error);
      set({ isLoading: false });
    }
  },
  toggleRole: async () => {
    const state = useAuthStore.getState();
    if (!state.profile || !state.user) return;
    
    const newRole = state.profile.role === 'admin' ? 'user' : 'admin';
    
    // Update local state immediately for snappy UI
    set({ profile: { ...state.profile, role: newRole } });
    
    // Update in database
    await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', state.user.id);
  },
  signOut: async () => {
    await supabase.auth.signOut();
    set({ user: null, profile: null });
  },
}));
