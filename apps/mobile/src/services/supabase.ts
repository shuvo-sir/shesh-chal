import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase = createClient(
  url || 'https://placeholder.supabase.co',
  anonKey || 'placeholder',
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  },
);

export async function ensureAuth(): Promise<string> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured in this build.');
  }
  const existing = await supabase.auth.getSession();
  if (existing.data.session?.user) return existing.data.session.user.id;
  const signed = await supabase.auth.signInAnonymously();
  if (signed.error || !signed.data.user) {
    throw new Error(signed.error?.message ?? 'anonymous sign-in failed');
  }
  return signed.data.user.id;
}