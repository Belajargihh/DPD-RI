import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { aspirationFormSchema } from '@/lib/validation';
import { createAspiration, getAllAspirations } from '@/lib/data/store';
import { isAdminAuthenticated } from '@/lib/auth';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { AspirationCategory, AspirationStatus, Regency } from '@/types/portal';

// Rate limiter sederhana per IP (maksimal 5 pengiriman per 10 menit)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 5) {
    return false;
  }
  entry.count += 1;
  return true;
}

export async function GET(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const regency = (searchParams.get('regency') ?? 'Semua') as Regency | 'Semua';
  const status = (searchParams.get('status') ?? 'Semua') as AspirationStatus | 'Semua';

  const items = await getAllAspirations({ regency, status });
  return NextResponse.json({ data: items });
}

export async function POST(request: NextRequest) {
  try {
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local-client';
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: 'Terlalu banyak pengiriman dalam waktu singkat. Silakan coba lagi nanti.' },
        { status: 429 }
      );
    }

    const formData = await request.formData();
    const rawPayload = {
      senderName: String(formData.get('senderName') ?? ''),
      senderContact: String(formData.get('senderContact') ?? ''),
      regency: String(formData.get('regency') ?? ''),
      category: String(formData.get('category') ?? ''),
      subject: String(formData.get('subject') ?? ''),
      description: String(formData.get('description') ?? ''),
      website: String(formData.get('website') ?? ''),
    };

    const parsed = aspirationFormSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Data tidak valid',
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    let attachmentUrl: string | null = null;
    let attachmentName: string | null = null;
    const file = formData.get('attachment');

    if (file instanceof File && file.size > 0) {
      const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
      if (!allowedTypes.includes(file.type)) {
        return NextResponse.json(
          { error: 'Format lampiran harus PDF, JPG, atau PNG.' },
          { status: 400 }
        );
      }
      if (file.size > 5 * 1024 * 1024) {
        return NextResponse.json(
          { error: 'Ukuran lampiran maksimal 5 MB.' },
          { status: 400 }
        );
      }

      const ext = path.extname(file.name) || '.bin';
      const safeName = `lampiran-${Date.now()}${ext}`;
      const buffer = Buffer.from(await file.arrayBuffer());
      attachmentName = file.name;

      if (isSupabaseConfigured()) {
        const supabase = await createSupabaseServerClient();
        if (supabase) {
          const storagePath = `uploads/${safeName}`;
          const { error: uploadErr } = await supabase.storage
            .from('aspirations-attachments')
            .upload(storagePath, buffer, {
              contentType: file.type,
              upsert: false,
            });
          if (uploadErr) {
            return NextResponse.json(
              { error: 'Gagal mengunggah lampiran ke storage.' },
              { status: 500 }
            );
          }
          attachmentUrl = storagePath;
        }
      } else {
        const uploadDir = path.join(process.cwd(), 'public', 'uploads');
        if (!fs.existsSync(uploadDir)) {
          fs.mkdirSync(uploadDir, { recursive: true });
        }
        fs.writeFileSync(path.join(uploadDir, safeName), buffer);
        attachmentUrl = `/uploads/${safeName}`;
      }
    }

    const created = await createAspiration({
      senderName: parsed.data.senderName,
      senderContact: parsed.data.senderContact,
      regency: parsed.data.regency as Regency,
      category: parsed.data.category as AspirationCategory,
      subject: parsed.data.subject,
      description: parsed.data.description,
      attachmentUrl,
      attachmentName,
    });

    if (!created) {
      return NextResponse.json(
        { error: 'Gagal menyimpan aspirasi ke database.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ data: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'Terjadi kesalahan saat memproses aspirasi.' },
      { status: 500 }
    );
  }
}
