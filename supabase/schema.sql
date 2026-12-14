-- =============================================================================
-- Skema Database Portal Resmi & Layanan Aspirasi Digital
-- Kantor Perwakilan DPD RI Provinsi Papua Barat Daya
-- =============================================================================

-- Aktifkan ekstensi UUID
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Tabel: senators (Data 4 Anggota DPD RI Dapil Papua Barat Daya)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.senators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_code TEXT,
  name TEXT NOT NULL,
  committee TEXT NOT NULL,
  alat_kelengkapan TEXT[] DEFAULT '{}',
  role_title TEXT DEFAULT 'Anggota DPD RI',
  bio TEXT NOT NULL,
  focus_areas TEXT[] DEFAULT '{}',
  photo_url TEXT NOT NULL,
  explainer_html_url TEXT,
  display_order INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 2. Tabel: posts (Berita, Rilis Pers, Pengumuman, & Galeri)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Kegiatan Kantor', 'Kegiatan Senator', 'Pengumuman')),
  excerpt TEXT NOT NULL,
  content TEXT NOT NULL,
  thumbnail_url TEXT NOT NULL,
  gallery_urls TEXT[] DEFAULT '{}',
  senator_id UUID REFERENCES public.senators(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_posts_status_published ON public.posts(status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_category ON public.posts(category);

-- -----------------------------------------------------------------------------
-- 3. Tabel: aspirations (Data Aspirasi Masyarakat 6 Kab/Kota PBD)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.aspirations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_code TEXT UNIQUE NOT NULL,
  sender_name TEXT NOT NULL,
  sender_contact TEXT,
  regency TEXT NOT NULL CHECK (
    regency IN (
      'Kota Sorong',
      'Kabupaten Sorong',
      'Kabupaten Sorong Selatan',
      'Kabupaten Raja Ampat',
      'Kabupaten Tambrauw',
      'Kabupaten Maybrat'
    )
  ),
  category TEXT NOT NULL CHECK (
    category IN ('Infrastruktur', 'Pendidikan', 'Kesehatan', 'Adat', 'Ekonomi', 'Lainnya')
  ),
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  attachment_url TEXT,
  status TEXT NOT NULL DEFAULT 'Masuk' CHECK (
    status IN ('Masuk', 'Diverifikasi Admin', 'Diteruskan ke Senator/Komite', 'Selesai')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_aspirations_ticket_code ON public.aspirations(ticket_code);
CREATE INDEX IF NOT EXISTS idx_aspirations_regency ON public.aspirations(regency);
CREATE INDEX IF NOT EXISTS idx_aspirations_status ON public.aspirations(status);

-- -----------------------------------------------------------------------------
-- 4. Tabel: aspiration_logs (Riwayat Timeline Lacak Tiket)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.aspiration_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aspiration_id UUID NOT NULL REFERENCES public.aspirations(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (
    status IN ('Masuk', 'Diverifikasi Admin', 'Diteruskan ke Senator/Komite', 'Selesai')
  ),
  public_note TEXT NOT NULL,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_aspiration_logs_aspiration_id ON public.aspiration_logs(aspiration_id, created_at ASC);

-- -----------------------------------------------------------------------------
-- 5. Row Level Security (RLS)
-- -----------------------------------------------------------------------------
ALTER TABLE public.senators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aspirations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aspiration_logs ENABLE ROW LEVEL SECURITY;

-- Publik hanya boleh SELECT senators
CREATE POLICY "Publik dapat membaca data senator"
  ON public.senators FOR SELECT
  USING (true);

-- Admin terautentikasi dapat mengelola senators
CREATE POLICY "Admin dapat mengelola data senator"
  ON public.senators FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Publik hanya boleh SELECT posts yang published
CREATE POLICY "Publik dapat membaca berita terbit"
  ON public.posts FOR SELECT
  USING (status = 'published');

-- Admin terautentikasi dapat mengelola semua posts
CREATE POLICY "Admin dapat mengelola berita"
  ON public.posts FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Publik hanya boleh INSERT ke aspirations (pelacakan tiket lewat Server Action/API non-sensitif)
CREATE POLICY "Publik dapat mengirim aspirasi"
  ON public.aspirations FOR INSERT
  WITH CHECK (true);

-- Admin terautentikasi dapat membaca & memperbarui aspirations
CREATE POLICY "Admin dapat melihat semua aspirasi"
  ON public.aspirations FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admin dapat memperbarui status aspirasi"
  ON public.aspirations FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Publik boleh INSERT log awal atau Admin mengelola log
CREATE POLICY "Publik dapat membuat log awal aspirasi"
  ON public.aspiration_logs FOR INSERT
  WITH CHECK (status = 'Masuk');

CREATE POLICY "Admin dapat mengelola log aspirasi"
  ON public.aspiration_logs FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- -----------------------------------------------------------------------------
-- 6. Storage Bucket untuk Lampiran Aspirasi & Media Berita
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('aspirations-attachments', 'aspirations-attachments', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('portal-media', 'portal-media', true)
ON CONFLICT (id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 7. Seed Awal: 4 Senator Dapil Papua Barat Daya (Urutan B-149 s.d. B-152)
-- -----------------------------------------------------------------------------
INSERT INTO public.senators (member_code, name, committee, alat_kelengkapan, role_title, bio, focus_areas, photo_url, explainer_html_url, display_order)
VALUES
  (
    'B-149',
    'Paul Finsen Mayor, S.I.P., CM.NNLP',
    'Komite I',
    ARRAY['Komite I', 'Badan Urusan Legislasi Daerah (BULD)'],
    'Anggota DPD RI Dapil Papua Barat Daya',
    'Memperjuangkan penguatan otonomi daerah, tata kelola pemerintahan kampung/distrik, pertanahan adat, dan percepatan pelayanan publik di Provinsi Papua Barat Daya.',
    ARRAY['Otonomi Daerah', 'Pertanahan & Adat', 'Legislasi Daerah (BULD)'],
    '/images/senators/paul_finsen_mayor.jpg',
    '/explainer/senators/paul-finsen-mayor/index.html',
    1
  ),
  (
    'B-150',
    'Pdt. Mamberob Y. Rumakiek, S.Si., M.Kesos.',
    'Komite IV',
    ARRAY['Komite IV', 'Panitia Urusan Rumah Tangga (PURT)'],
    'Anggota DPD RI Dapil Papua Barat Daya',
    'Mengawal kebijakan fiskal daerah, alokasi Dana Otonomi Khusus (Otsus), pengawasan APBN/APBD, serta penguatan UMKM dan koperasi lokal.',
    ARRAY['Kebijakan Fiskal & APBN', 'Dana Otonomi Khusus', 'UMKM & Koperasi'],
    '/images/senators/mamberob_rumakiek_2024.jpg',
    '/explainer/senators/mamberob-rumakiek/index.html',
    2
  ),
  (
    'B-151',
    'Agustinus R. Kambuaya, S.I.P., S.H.',
    'Komite II',
    ARRAY['Komite II', 'Panitia Perancang Undang-Undang (PPUU)', 'Badan Kerja Sama Parlemen (BKSP)'],
    'Anggota DPD RI Dapil Papua Barat Daya',
    'Berfokus pada pembangunan infrastruktur konektivitas darat-laut, pengelolaan sumber daya alam berkelanjutan, serta pemberdayaan ekonomi masyarakat pesisir dan kepulauan.',
    ARRAY['Infrastruktur & Konektivitas', 'Sumber Daya Alam', 'Perancangan UU & Kerja Sama Parlemen'],
    '/images/senators/agustinus_kambuaya.jpg',
    '/explainer/senators/agustinus-kambuaya/index.html',
    3
  ),
  (
    'B-152',
    'H. Hartono',
    'Komite III',
    ARRAY['Komite III', 'Badan Akuntabilitas Publik (BAP)'],
    'Anggota DPD RI Dapil Papua Barat Daya',
    'Mengawal peningkatan kualitas pendidikan, layanan kesehatan di wilayah 3T, pelestarian kebudayaan daerah, serta perlindungan sosial bagi masyarakat Papua Barat Daya.',
    ARRAY['Pendidikan & SDM', 'Kesehatan Masyarakat', 'Akuntabilitas Publik (BAP)'],
    '/images/senators/hartono.jpg',
    '/explainer/senators/hartono/index.html',
    4
  );

-- -----------------------------------------------------------------------------
-- 8. Tabel: inventory_items (Inventaris & Ceklis Stok Opname Kantor)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.inventory_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_no INT NOT NULL DEFAULT 1,
  name TEXT NOT NULL,
  specification TEXT NOT NULL DEFAULT '',
  quantity INT NOT NULL DEFAULT 1,
  unit TEXT NOT NULL DEFAULT 'UNIT',
  item_code TEXT NOT NULL DEFAULT 'Belum ada',
  condition TEXT NOT NULL DEFAULT 'BAIK' CHECK (
    condition IN ('BAIK', 'RUSAK RINGAN', 'RUSAK BERAT', 'PERLU SERVIS', 'BELUM ADA')
  ),
  location TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  is_checked BOOLEAN NOT NULL DEFAULT false,
  checked_at TIMESTAMPTZ,
  checked_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inventory_items_no ON public.inventory_items(item_no ASC, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_inventory_items_location ON public.inventory_items(location);

ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin dapat mengelola data inventaris"
  ON public.inventory_items FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Petugas form dapat membaca inventaris"
  ON public.inventory_items FOR SELECT
  USING (true);

CREATE POLICY "Petugas form dapat memperbarui status cek inventaris"
  ON public.inventory_items FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- -----------------------------------------------------------------------------
-- 9. Tabel: inventory_check_reports (Riwayat Laporan Cek Mingguan)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.inventory_check_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  week_label TEXT NOT NULL,
  check_date DATE NOT NULL DEFAULT CURRENT_DATE,
  inspector_name TEXT NOT NULL,
  location_filter TEXT NOT NULL DEFAULT 'Semua Ruangan',
  total_items INT NOT NULL DEFAULT 0,
  checked_count INT NOT NULL DEFAULT 0,
  issue_count INT NOT NULL DEFAULT 0,
  general_notes TEXT NOT NULL DEFAULT '',
  entries JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inventory_check_reports_date
  ON public.inventory_check_reports(check_date DESC, created_at DESC);

ALTER TABLE public.inventory_check_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Petugas dapat mengirim laporan cek mingguan"
  ON public.inventory_check_reports FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admin dapat melihat dan menghapus laporan cek mingguan"
  ON public.inventory_check_reports FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);


-- -----------------------------------------------------------------------------
-- 10. Tabel: issue_radar_items (Radar Isu & Aspirasi Publik PBD)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.issue_radar_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  source_name TEXT NOT NULL DEFAULT 'Media Online',
  source_url TEXT NOT NULL DEFAULT '',
  source_type TEXT NOT NULL DEFAULT 'berita_rss'
    CHECK (source_type IN ('berita_rss', 'sosmed_clip', 'youtube', 'laporan_staf')),
  regency TEXT NOT NULL DEFAULT 'Tingkat Provinsi PBD',
  committee TEXT NOT NULL DEFAULT 'Komite I'
    CHECK (committee IN ('Komite I', 'Komite II', 'Komite III', 'Komite IV')),
  senator_name TEXT NOT NULL DEFAULT '',
  topic_tag TEXT NOT NULL DEFAULT 'Pemerintahan',
  urgency TEXT NOT NULL DEFAULT 'Sedang'
    CHECK (urgency IN ('Tinggi', 'Sedang', 'Rendah')),
  status TEXT NOT NULL DEFAULT 'baru'
    CHECK (status IN ('baru', 'aspirasi', 'ditindaklanjuti', 'diabaikan')),
  staff_notes TEXT NOT NULL DEFAULT '',
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_issue_radar_published
  ON public.issue_radar_items(published_at DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_issue_radar_status
  ON public.issue_radar_items(status);

CREATE INDEX IF NOT EXISTS idx_issue_radar_committee
  ON public.issue_radar_items(committee);

ALTER TABLE public.issue_radar_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin dapat mengelola radar isu"
  ON public.issue_radar_items FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);
