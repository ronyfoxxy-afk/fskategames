// CRUD de Promoções Gamer do painel admin (protegido pelo proxy em /api/admin/*).
import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin, hasServiceKey } from '@/lib/supabase-admin'
import { normalizarUrlPromocao } from '@/lib/promocoes'

function fail(error: { message: string } | null, status = 400) {
  const hint = hasServiceKey ? '' : ' (falta a variável SUPABASE_SERVICE_KEY no Vercel)'
  return NextResponse.json({ error: (error?.message || 'Erro') + hint }, { status })
}

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('promocoes')
    .select('*')
    .order('featured', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(200)
  if (error) return fail(error)
  return NextResponse.json({ promocoes: data || [], hasServiceKey })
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
  const row: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (b.title !== undefined) row.title = b.title.trim()
  if (b.description !== undefined) row.description = b.description?.trim() || null
  if (b.store !== undefined) row.store = b.store.trim() || 'Loja Parceira'
  if (b.category !== undefined) row.category = b.category.trim() || 'Geral'
  if (b.price_original !== undefined) row.price_original = b.price_original?.trim() || null
  if (b.price_promo !== undefined) row.price_promo = b.price_promo.trim()
  if (b.discount_label !== undefined) row.discount_label = b.discount_label?.trim() || null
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
  row.source = 'manual'
  const { data, error } = await supabaseAdmin.from('promocoes').insert(row).select('*').single()
  if (error) return fail(error)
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
  const { data, error } = await supabaseAdmin.from('promocoes').update(row).eq('id', b.id).select('*').single()
  if (error) return fail(error)
  revalidatePath('/promocoes')
  return NextResponse.json({ promocao: data })
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'ID obrigatório.' }, { status: 400 })
  const { error } = await supabaseAdmin.from('promocoes').delete().eq('id', id)
  if (error) return fail(error)
  revalidatePath('/promocoes')
  return NextResponse.json({ ok: true })
}
