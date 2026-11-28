import { createClient } from '@supabase/supabase-js';
import { isSupabaseConfigured } from './client';

let cachedPublicClient: ReturnType<typeof createClient> | null = null;

/**
 * Stateless public Supabase client (tanpa cookies) untuk query publik read-only
 * agar halaman publik mendukung ISR caching & prefetching Next.js secara instan.
 */
export function createSupabasePublicClient() {
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (!cachedPublicClient) {
    cachedPublicClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );
  }
  return cachedPublicClient;
}
