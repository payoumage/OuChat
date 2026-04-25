import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://lhtavozaixihaxxbnqqc.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_fPME1-9yIYqk5RERdf5nrw_HYM7cvtm';

let supabaseInstance: SupabaseClient | null = null;
export const supabase: SupabaseClient = (() => {
  if (!supabaseInstance) {
    supabaseInstance = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false
      }
    });
  }
  return supabaseInstance;
})();

// Service role client for server-side ops (mutations without RLS)
let supabaseServiceInstance: SupabaseClient | null = null;
export const supabaseService: SupabaseClient = (() => {
  if (!supabaseServiceInstance) {
    supabaseServiceInstance = createClient(supabaseUrl, import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY || '', {
      auth: { autoRefreshToken: false, persistSession: false }
    });
  }
  return supabaseServiceInstance;
})();
