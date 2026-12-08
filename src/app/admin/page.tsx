import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  getInventoryCheckReports,
  getInventoryItems,
  getPosts,
  getSenators,
} from '@/lib/data/store';
import { AdminDashboardClient } from '@/components/admin/AdminDashboardClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Dashboard Admin',
};

export default async function AdminPage() {
  let adminEmail = 'humas@dpd-pbd.go.id';

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        redirect('/admin/login');
      }
      adminEmail = data.user.email ?? adminEmail;
    }
  } else {
    const cookieStore = await cookies();
    const token = cookieStore.get('dpd_admin_demo')?.value;
    if (token !== 'authenticated') {
      redirect('/admin/login');
    }
  }

  const [posts, senators, inventoryRes, checkReports] = await Promise.all([
    getPosts({ includeDrafts: true }),
    getSenators(),
    getInventoryItems(),
    getInventoryCheckReports(),
  ]);

  return (
    <AdminDashboardClient
      initialPosts={posts}
      initialSenators={senators}
      initialInventory={inventoryRes.items}
      initialCheckReports={checkReports}
      inventoryNeedsSetup={inventoryRes.needsTableSetup}
      adminEmail={adminEmail}
    />
  );
}
