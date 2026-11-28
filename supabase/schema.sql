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
  name TEXT NOT NULL,
  committee TEXT NOT NULL,
  role_title TEXT DEFAULT 'Anggota DPD RI',
  bio TEXT NOT NULL,
  focus_areas TEXT[] DEFAULT '{}',
  photo_url TEXT NOT NULL,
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
-- 7. Seed Awal: 4 Senator Dapil Papua Barat Daya
-- -----------------------------------------------------------------------------
INSERT INTO public.senators (name, committee, role_title, bio, focus_areas, photo_url, display_order)
VALUES
  (
    'Paul Finsen Mayor, S.I.P.',
    'Komite I',
    'Anggota DPD RI Dapil Papua Barat Daya',
    'Memperjuangkan penguatan otonomi daerah, tata kelola pemerintahan kampung/distrik, pertanahan adat, dan percepatan pelayanan publik di Provinsi Papua Barat Daya.',
    ARRAY['Otonomi Daerah', 'Pertanahan & Adat', 'Pemerintahan Kampung'],
    '/images/senators/paul_finsen_mayor.jpg',
    1
  ),
  (
    'Agustinus R. Kambuaya, S.I.P.',
    'Komite II',
    'Anggota DPD RI Dapil Papua Barat Daya',
    'Berfokus pada pembangunan infrastruktur konektivitas darat-laut, pengelolaan sumber daya alam berkelanjutan, serta pemberdayaan ekonomi masyarakat pesisir dan kepulauan.',
    ARRAY['Infrastruktur & Konektivitas', 'Sumber Daya Alam', 'Ekonomi Pesisir'],
    '/images/senators/agustinus_kambuaya.jpg',
    2
  ),
  (
    'H. Hartono',
    'Komite III',
    'Anggota DPD RI Dapil Papua Barat Daya',
    'Mengawal peningkatan kualitas pendidikan, layanan kesehatan di wilayah 3T, pelestarian kebudayaan daerah, serta perlindungan sosial bagi masyarakat Papua Barat Daya.',
    ARRAY['Pendidikan & SDM', 'Kesehatan Masyarakat', 'Sosial & Kebudayaan'],
    '/images/senators/hartono.jpg',
    3
  ),
  (
    'Mamberob Y. Rumakiek, S.Si., M.Kesos.',
    'Komite IV',
    'Anggota DPD RI Dapil Papua Barat Daya',
    'Mengawal kebijakan fiskal daerah, alokasi Dana Otonomi Khusus (Otsus), pengawasan APBN/APBD, serta penguatan UMKM dan koperasi lokal.',
    ARRAY['Kebijakan Fiskal & APBN', 'Dana Otonomi Khusus', 'UMKM & Koperasi'],
    '/images/senators/mamberob_rumakiek.jpg',
    4
  );
