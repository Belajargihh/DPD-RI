import { getPublicInventoryItems } from '@/lib/data/store';
import { WeeklyCheckFormClient } from '@/components/inventory/WeeklyCheckFormClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Form Cek Inventaris Mingguan',
  description:
    'Formulir pengecekan fisik inventaris barang milik negara (BMN) Kantor Perwakilan DPD RI Provinsi Papua Barat Daya.',
};

export default async function CekInventarisPage() {
  const items = await getPublicInventoryItems();
  return <WeeklyCheckFormClient initialItems={items} />;
}
