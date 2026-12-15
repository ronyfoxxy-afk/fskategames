// CRUD de Promoções Gamer do painel admin (protegido pelo proxy em /api/admin/*).
import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { calcularDescontoAuto, extrairImagemDoLink, formatarPrecoBRL, normalizarUrlPromocao } from '@/lib/promocoes'

function getRpcToken(): string {
  return process.env.N8N_PROMOCOES_SECRET || ''
}

export async function GET() {
  const { data, error } = await supabaseAdmin.rpc('promocoes_admin_list', {
    p_token: getRpcToken(),
    p_status: null,
    p_limit: 200,
  })
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ promocoes: data || [] })
}

type Body = {
  id?: string
  title?: string
  description?: string | null
  store?: string
  category?: string
  price_original?: string | null
  price_promo?: string
  discount_label?: string | null
  coupon?: string | null
  affiliate_url?: string
  image_url?: string | null
  featured?: boolean
  status?: 'published' | 'draft' | 'expired'
  expires_at?: string | null
}

function toRow(b: Body) {
  const row: Record<string, unknown> = {}
  if (b.title !== undefined) row.title = b.title.trim()
  if (b.description !== undefined) row.description = b.description?.trim() || null
  if (b.store !== undefined) row.store = b.store.trim() || 'Loja Parceira'
  if (b.category !== undefined) row.category = b.category.trim() || 'Geral'
  if (b.price_original !== undefined) row.price_original = formatarPrecoBRL(b.price_original)
  if (b.price_promo !== undefined) row.price_promo = formatarPrecoBRL(b.price_promo) || b.price_promo.trim()
  if (b.discount_label !== undefined) {
    row.discount_label = b.discount_label?.trim() || calcularDescontoAuto(b.price_original, b.price_promo)
  }
  if (b.coupon !== undefined) row.coupon = b.coupon?.trim() || null
  if (b.affiliate_url !== undefined) {
    const u = normalizarUrlPromocao(b.affiliate_url)
    if (!u) throw new Error('Link promocional inválido (use https://...).')
    row.affiliate_url = u
  }
  if (b.image_url !== undefined) {
    row.image_url = b.image_url?.trim() ? normalizarUrlPromocao(b.image_url) : null
  }
  if (b.featured !== undefined) row.featured = Boolean(b.featured)
  if (b.status !== undefined) row.status = b.status
  if (b.expires_at !== undefined) row.expires_at = b.expires_at || null
  return row
}

export async function POST(req: NextRequest) {
  const b = (await req.json()) as Body
  if (!b.title?.trim()) return NextResponse.json({ error: 'Título é obrigatório.' }, { status: 400 })
  if (!b.price_promo?.trim()) return NextResponse.json({ error: 'Preço promocional é obrigatório.' }, { status: 400 })
  let row: Record<string, unknown>
  try {
    row = toRow({ store: 'Loja Parceira', category: 'Periféricos', status: 'published', featured: false, ...b })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 })
  }
  if (!row.image_url && typeof row.affiliate_url === 'string') {
    row.image_url = await extrairImagemDoLink(row.affiliate_url)
  }
  row.source = 'manual'
  const { data, error } = await supabaseAdmin.rpc('promocoes_admin_upsert', {
    p_token: getRpcToken(),
    p_row: row,
  })
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  revalidatePath('/promocoes')
  return NextResponse.json({ promocao: data })
}

export async function PATCH(req: NextRequest) {
  const b = (await req.json()) as Body
  if (!b.id) return NextResponse.json({ error: 'ID obrigatório.' }, { status: 400 })
  let row: Record<string, unknown>
  try {
    row = toRow(b)
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 })
  }
  const { data, error } = await supabaseAdmin.rpc('promocoes_admin_patch', {
    p_token: getRpcToken(),
    p_id: b.id,
    p_external_id: null,
    p_patch: row,
  })
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  revalidatePath('/promocoes')
  return NextResponse.json({ promocao: data })
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'ID obrigatório.' }, { status: 400 })
  const { error } = await supabaseAdmin.rpc('promocoes_admin_delete', {
    p_token: getRpcToken(),
    p_id: id,
    p_external_id: null,
  })
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  revalidatePath('/promocoes')
  return NextResponse.json({ ok: true })
}
