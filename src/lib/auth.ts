import { cookies } from 'next/headers';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function isAdminAuthenticated(): Promise<boolean> {
  return Boolean(await getAuthenticatedAdminEmail());
}

export async function getAuthenticatedAdminEmail(): Promise<string | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return null;
    const { data } = await supabase.auth.getUser();
    return data.user?.email ?? null;
  }

  const cookieStore = await cookies();
  const isDemo = cookieStore.get('dpd_admin_demo')?.value === 'authenticated';
  return isDemo ? 'papua.baratdaya@dpd.go.id' : null;
}
