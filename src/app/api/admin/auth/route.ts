import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const DEMO_COOKIE = 'dpd_admin_demo';

export async function GET() {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        return NextResponse.json({ authenticated: true, email: data.user.email });
      }
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(DEMO_COOKIE)?.value;
  if (token === 'authenticated') {
    return NextResponse.json({ authenticated: true, email: 'papua.baratdaya@dpd.go.id' });
  }
  return NextResponse.json({ authenticated: false }, { status: 401 });
}

export async function POST(request: NextRequest) {
  try {
    const { email, password } = (await request.json()) as {
      email?: string;
      password?: string;
    };

    if (!email || !password) {
      return NextResponse.json({ error: 'Email dan kata sandi wajib diisi.' }, { status: 400 });
    }

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error || !data.user) {
          return NextResponse.json(
            { error: 'Kredensial tidak sesuai atau akun belum terdaftar.' },
            { status: 401 }
          );
        }
        return NextResponse.json({ authenticated: true, email: data.user.email });
      }
    }

    // Mode demo lokal untuk pengujian MVP sebelum Supabase dihubungkan
    const demoEmails = new Set(['papua.baratdaya@dpd.go.id', 'humas@dpd-pbd.go.id']);
    if (demoEmails.has(email.trim().toLowerCase()) && password === 'Dpdripbd@12') {
      const response = NextResponse.json({
        authenticated: true,
        email,
        mode: 'demo',
      });
      response.cookies.set(DEMO_COOKIE, 'authenticated', {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 8,
      });
      return response;
    }

    return NextResponse.json(
      { error: 'Email atau kata sandi tidak sesuai.' },
      { status: 401 }
    );
  } catch {
    return NextResponse.json({ error: 'Gagal memproses login.' }, { status: 500 });
  }
}

export async function DELETE() {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
  }

  const response = NextResponse.json({ success: true });
  response.cookies.delete(DEMO_COOKIE);
  return response;
}
