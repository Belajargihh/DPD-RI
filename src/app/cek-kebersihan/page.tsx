import { getPublicCleaningTasks } from '@/lib/data/store';
import { CleaningCheckFormClient } from '@/components/cleaning/CleaningCheckFormClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Form Cek Kebersihan & Piket Kantor',
  description:
    'Formulir pengecekan kebersihan dan piket harian/mingguan Kantor Perwakilan DPD RI Provinsi Papua Barat Daya.',
};

export default async function CekKebersihanPage() {
  const tasks = await getPublicCleaningTasks();
  return <CleaningCheckFormClient initialTasks={tasks} />;
}
