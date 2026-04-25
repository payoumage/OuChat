import { createContext } from 'react';
import { User as AuthUser, Session } from '@supabase/supabase-js';
import { User } from '@/lib/api';

export interface AuthContextType {
    user: AuthUser | null;
    session: Session | null;
    profile: User | null;
    loading: boolean;
    signOut: () => Promise<void>;
    isAuthenticated: boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

