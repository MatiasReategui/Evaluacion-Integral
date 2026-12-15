import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export function GET() {
  return NextResponse.json({
    status: 'ok',
    ambiente: process.env.NEXT_PUBLIC_APP_ENV ?? 'development',
    timestamp: new Date().toISOString(),
    uptimeSegundos: Math.round(process.uptime()),
    memoriaMB: Math.round(process.memoryUsage().rss / 1024 / 1024)
  });
}
