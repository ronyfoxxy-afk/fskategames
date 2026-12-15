import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-admin'

export async function POST(req: NextRequest) {
  try {
    const { id } = (await req.json()) as { id?: string }
    if (!id || typeof id !== 'string') {
      return NextResponse.json({ ok: false }, { status: 400 })
    }
    await supabaseAdmin.rpc('promocoes_track_click', { p_id: id })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 })
  }
}
