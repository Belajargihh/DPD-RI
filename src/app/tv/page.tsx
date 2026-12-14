import { getPublicSignageData } from '@/lib/data/store';
import { TvDisplayPlayer } from '@/components/signage/TvDisplayPlayer';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Display TV Lobi | DPD RI Papua Barat Daya',
  description:
    'Layar Digital Signage Ruang Tamu Kantor Perwakilan DPD RI Provinsi Papua Barat Daya.',
};

export default async function TvDisplayPage() {
  const initialData = await getPublicSignageData();
  return <TvDisplayPlayer initialData={initialData} />;
}
