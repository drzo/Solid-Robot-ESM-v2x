import { createClient } from '@supabase/supabase-js';

// Use fallback values for Supabase URL and key if environment variables are not set
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder-url.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder-key';

// Create a single supabase client for interacting with the database
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Check if Supabase connection is configured
export const isSupabaseConfigured = () => {
  return supabaseUrl && supabaseAnonKey && 
    supabaseUrl !== 'your-supabase-url' && 
    supabaseAnonKey !== 'your-supabase-anon-key' &&
    supabaseUrl !== 'https://placeholder-url.supabase.co' &&
    supabaseAnonKey !== 'placeholder-key';
};

// Login anonymously to avoid RLS issues
export const ensureAnonymousAuth = async () => {
  try {
    // Check if already authenticated
    const { data: authData } = await supabase.auth.getSession();
    
    if (!authData.session) {
      // If not authenticated, try to sign in anonymously
      const { error } = await supabase.auth.signInAnonymously();
      if (error) {
        console.error('Error signing in anonymously:', error);
        return false;
      }
      console.log('Signed in anonymously');
      return true;
    }
    
    return true;
  } catch (error) {
    console.error('Auth error:', error);
    return false;
  }
};