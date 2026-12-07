import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { createInventoryItem, getInventoryItems } from '@/lib/data/store';
import { inventoryItemSchema } from '@/lib/validation';
import type { InventoryCondition } from '@/types/portal';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
  }

  const { items, needsTableSetup } = await getInventoryItems();
  return NextResponse.json({ data: items, needsTableSetup });
}

export async function POST(request: NextRequest) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = inventoryItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Data inventaris tidak valid.' },
        { status: 400 }
      );
    }

    const created = await createInventoryItem({
      name: parsed.data.name,
      specification: parsed.data.specification,
      quantity: parsed.data.quantity,
      unit: parsed.data.unit,
      itemCode: parsed.data.itemCode,
      condition: parsed.data.condition as InventoryCondition,
      location: parsed.data.location,
      notes: parsed.data.notes,
    });

    if (!created) {
      return NextResponse.json(
        { error: 'Gagal menyimpan barang inventaris. Pastikan tabel inventory_items sudah dibuat.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ data: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Gagal memproses permintaan.' }, { status: 500 });
  }
}
