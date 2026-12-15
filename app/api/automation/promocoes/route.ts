// Webhook / API REST de Promoções Gamer para automação no n8n.
// Autenticação: header `x-automation-secret: <ADMIN_SECRET>` (ou `Authorization: Bearer <ADMIN_SECRET>`).
import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase-admin'
import {
  formatarMensagemWhatsApp,
  normalizarUrlPromocao,
  SITE_PROMOCOES_URL,
  WHATSAPP_PROMOCOES_URL,
} from '@/lib/promocoes'

function authorized(req: NextRequest): boolean {
  const secret = process.env.ADMIN_SECRET
  if (!secret) return false
  const headerSecret = req.headers.get('x-automation-secret')
  if (headerSecret && headerSecret === secret) return true
  const auth = req.headers.get('authorization') || ''
  if (auth.startsWith('Bearer ') && auth.slice(7).trim() === secret) return true
  return false
}

type PromoPayload = {
  title?: string
  description?: string | null
  store?: string | null
  category?: string | null
  price_original?: string | null
  price_promo?: string
  discount_label?: string | null
  coupon?: string | null
  affiliate_url?: string
  image_url?: string | null
  featured?: boolean
  status?: 'published' | 'draft' | 'expired'
  expires_at?: string | null
  external_id?: string | null
  // Aliases amigáveis para fluxos n8n
  titulo?: string
  descricao?: string | null
  loja?: string | null
  categoria?: string | null
  preco_original?: string | null
  preco_promocional?: string
  preco?: string
  desconto?: string | null
  cupom?: string | null
  link?: string
  url?: string
  imagem?: string | null
  destaque?: boolean
}

function normalizeItem(raw: PromoPayload) {
  const title = String(raw.title || raw.titulo || '').trim()
  const price_promo = String(raw.price_promo || raw.preco_promocional || raw.preco || '').trim()
  const affiliate_url = normalizarUrlPromocao(raw.affiliate_url || raw.link || raw.url)
  if (!title) throw new Error('Campo obrigatório ausente: title (ou titulo)')
  if (!price_promo) throw new Error('Campo obrigatório ausente: price_promo (ou preco_promocional)')
  if (!affiliate_url) throw new Error('URL promocional inválida ou ausente: affiliate_url (ou link)')

  const statusRaw = raw.status || 'published'
  const status = (['published', 'draft', 'expired'].includes(statusRaw) ? statusRaw : 'published') as
    | 'published'
    | 'draft'
    | 'expired'

  const imgUrl = normalizarUrlPromocao(raw.image_url || raw.imagem)

  return {
    title,
    description: (raw.description ?? raw.descricao ?? null) ? String(raw.description ?? raw.descricao).trim() : null,
    store: String(raw.store || raw.loja || 'Loja Parceira').trim(),
    category: String(raw.category || raw.categoria || 'Geral').trim(),
    price_original: (raw.price_original ?? raw.preco_original ?? null)
      ? String(raw.price_original ?? raw.preco_original).trim()
      : null,
    price_promo,
    discount_label: (raw.discount_label ?? raw.desconto ?? null)
      ? String(raw.discount_label ?? raw.desconto).trim()
      : null,
    coupon: (raw.coupon ?? raw.cupom ?? null) ? String(raw.coupon ?? raw.cupom).trim() : null,
    affiliate_url,
    image_url: imgUrl,
    featured: Boolean(raw.featured ?? raw.destaque ?? false),
    status,
    expires_at: raw.expires_at || null,
    source: 'n8n' as const,
    external_id: raw.external_id ? String(raw.external_id).trim() : null,
    updated_at: new Date().toISOString(),
  }
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const status = req.nextUrl.searchParams.get('status')
  const limit = Math.min(200, Math.max(1, Number(req.nextUrl.searchParams.get('limit') || 50)))

  let q = supabaseAdmin
    .from('promocoes')
    .select('*')
    .order('featured', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit)

  if (status && ['published', 'draft', 'expired'].includes(status)) {
    q = q.eq('status', status)
  }

  const { data, error } = await q
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({
    success: true,
    count: (data || []).length,
    site_url: SITE_PROMOCOES_URL,
    whatsapp_group_url: WHATSAPP_PROMOCOES_URL,
    promocoes: data || [],
  })
}

export async function POST(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 })
  }

  const isBatch = Array.isArray(body) || (typeof body === 'object' && body !== null && Array.isArray((body as { items?: unknown[] }).items))
  const rawList: PromoPayload[] = Array.isArray(body)
    ? (body as PromoPayload[])
    : isBatch
      ? ((body as { items: PromoPayload[] }).items)
      : [body as PromoPayload]

  if (rawList.length === 0) {
    return NextResponse.json({ error: 'Nenhuma promoção enviada.' }, { status: 400 })
  }

  const saved = []
  for (const raw of rawList) {
    let row: ReturnType<typeof normalizeItem>
    try {
      row = normalizeItem(raw)
    } catch (e) {
      return NextResponse.json({ error: (e as Error).message }, { status: 400 })
    }

    if (row.external_id) {
      const { data: existing } = await supabaseAdmin
        .from('promocoes')
        .select('id')
        .eq('external_id', row.external_id)
        .maybeSingle()

      if (existing) {
        const { data, error } = await supabaseAdmin
          .from('promocoes')
          .update(row)
          .eq('id', existing.id)
          .select('*')
          .single()
        if (error) return NextResponse.json({ error: error.message }, { status: 400 })
        saved.push(data)
        continue
      }
    }

    const { data, error } = await supabaseAdmin.from('promocoes').insert(row).select('*').single()
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    saved.push(data)
  }

  revalidatePath('/promocoes')

  const first = saved[0]
  return NextResponse.json({
    success: true,
    count: saved.length,
    site_url: SITE_PROMOCOES_URL,
    whatsapp_group_url: WHATSAPP_PROMOCOES_URL,
    promocao: first,
    promocoes: saved,
    whatsapp_message: first ? formatarMensagemWhatsApp(first) : null,
    whatsapp_messages: saved.map(p => formatarMensagemWhatsApp(p)),
  })
}

export async function PATCH(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const b = (await req.json()) as { id?: string; external_id?: string; status?: 'published' | 'draft' | 'expired'; featured?: boolean; price_promo?: string; coupon?: string | null }
  if (!b.id && !b.external_id) {
    return NextResponse.json({ error: 'Informe id ou external_id.' }, { status: 400 })
  }

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (b.status && ['published', 'draft', 'expired'].includes(b.status)) patch.status = b.status
  if (b.featured !== undefined) patch.featured = Boolean(b.featured)
  if (b.price_promo !== undefined) patch.price_promo = String(b.price_promo).trim()
  if (b.coupon !== undefined) patch.coupon = b.coupon ? String(b.coupon).trim() : null

  let q = supabaseAdmin.from('promocoes').update(patch)
  q = b.id ? q.eq('id', b.id) : q.eq('external_id', b.external_id!)
  const { data, error } = await q.select('*').maybeSingle()
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  revalidatePath('/promocoes')
  return NextResponse.json({ success: true, promocao: data })
}

export async function DELETE(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const id = req.nextUrl.searchParams.get('id')
  const externalId = req.nextUrl.searchParams.get('external_id')
  if (!id && !externalId) {
    return NextResponse.json({ error: 'Informe ?id=... ou ?external_id=...' }, { status: 400 })
  }

  let q = supabaseAdmin.from('promocoes').delete()
  q = id ? q.eq('id', id) : q.eq('external_id', externalId!)
  const { error } = await q
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  revalidatePath('/promocoes')
  return NextResponse.json({ success: true })
}
