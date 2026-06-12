import { NextResponse } from 'next/server';
import { validateToken } from '@/lib/notion/client';

export async function GET() {
  const token = process.env.NOTION_TOKEN;
  if (!token)
    return NextResponse.json({ connected: false, error: 'NOTION_TOKEN이 설정되지 않았습니다.' }, { status: 500 });

  const valid = await validateToken(token);
  return NextResponse.json({ connected: valid });
}
