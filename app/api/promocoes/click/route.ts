import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-admin'

export async function POST(req: NextRequest) {
  try {
    const { id } = (await req.json()) as { id?: string }
    if (!id || typeof id !== 'string') {
      return NextResponse.json({ ok: false }, { status: 400 })
    }
    const { data } = await supabaseAdmin
      .from('promocoes')
      .select('clicks')
      .eq('id', id)
      .maybeSingle()
    if (data) {
      await supabaseAdmin
        .from('promocoes')
        .update({ clicks: (data.clicks || 0) + 1 })
        .eq('id', id)
    }
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 })
  }
}
