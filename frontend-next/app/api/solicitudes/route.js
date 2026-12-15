import { NextResponse } from 'next/server';
import { ESTADOS, obtenerSolicitudes } from '@/lib/data';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const estado = new URL(request.url).searchParams.get('estado');
  if (estado && !ESTADOS.includes(estado)) {
    return NextResponse.json({ error: 'Estado no válido.' }, { status: 400 });
  }
  return NextResponse.json(await obtenerSolicitudes({ estado: estado ?? undefined }));
}
