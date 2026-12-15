// Webhook / API REST de Promoções Gamer para automação no n8n.
// Autenticação: header `x-automation-secret: <N8N_PROMOCOES_SECRET>` (ou `Authorization: Bearer <token>`).
import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase-admin'
import {
  calcularDescontoAuto,
  extrairImagemDoLink,
  formatarMensagemWhatsApp,
  formatarPrecoBRL,
  normalizarUrlPromocao,
  SITE_PROMOCOES_URL,
  WHATSAPP_PROMOCOES_URL,
  type Promocao,
} from '@/lib/promocoes'

function getRpcToken(): string {
  return process.env.N8N_PROMOCOES_SECRET || ''
}

function authorized(req: NextRequest): boolean {
  const validSecrets = [process.env.N8N_PROMOCOES_SECRET, process.env.ADMIN_SECRET].filter(Boolean) as string[]
  if (validSecrets.length === 0) return false
  const headerSecret = (req.headers.get('x-automation-secret') || '').trim()
  if (headerSecret && validSecrets.includes(headerSecret)) return true
  const auth = req.headers.get('authorization') || ''
  if (auth.startsWith('Bearer ') && validSecrets.includes(auth.slice(7).trim())) return true
  return false
}

type PromoPayload = {
  title?: string
  description?: string | null
  store?: string | null
  category?: string | null
  price_original?: string | number | null
  price_promo?: string | number
  discount_label?: string | null
  coupon?: string | null
  affiliate_url?: string
  image_url?: string | null
  featured?: boolean
  status?: 'published' | 'draft' | 'expired'
  expires_at?: string | null
  external_id?: string | null
  // Aliases amigáveis em PT-BR e formatos comuns de APIs de afiliados para n8n
  titulo?: string
  descricao?: string | null
  loja?: string | null
  categoria?: string | null
  preco_original?: string | number | null
  preco_promocional?: string | number
  preco?: string | number
  desconto?: string | null
  cupom?: string | null
  link?: string
  url?: string
  imagem?: string | null
  image?: string | null
  img?: string | null
  thumbnail?: string | null
  picture?: string | null
  foto?: string | null
  photo?: string | null
  cover_image?: string | null
  destaque?: boolean
}

async function normalizeItem(raw: PromoPayload) {
  const title = String(raw.title || raw.titulo || '').trim()
  const rawPromo = raw.price_promo ?? raw.preco_promocional ?? raw.preco
  const price_promo = formatarPrecoBRL(rawPromo) || ''
  const rawOrig = raw.price_original ?? raw.preco_original ?? null
  const price_original = formatarPrecoBRL(rawOrig)
  const affiliate_url = normalizarUrlPromocao(raw.affiliate_url || raw.link || raw.url)
  if (!title) throw new Error('Campo obrigatório ausente: title (ou titulo)')
  if (!price_promo) throw new Error('Campo obrigatório ausente: price_promo (ou preco_promocional)')
  if (!affiliate_url) throw new Error('URL promocional inválida ou ausente: affiliate_url (ou link)')

  const statusRaw = raw.status || 'published'
  const status = (['published', 'draft', 'expired'].includes(statusRaw) ? statusRaw : 'published') as
    | 'published'
    | 'draft'
    | 'expired'

  const rawImg =
    raw.image_url ||
    raw.imagem ||
    raw.image ||
    raw.img ||
    raw.thumbnail ||
    raw.picture ||
    raw.foto ||
    raw.photo ||
    raw.cover_image
  let imgUrl = normalizarUrlPromocao(rawImg)
  if (!imgUrl) {
    imgUrl = await extrairImagemDoLink(affiliate_url)
  }

  const rawDiscount = raw.discount_label ?? raw.desconto ?? null
  const discount_label =
    (rawDiscount ? String(rawDiscount).trim() : null) || calcularDescontoAuto(price_original, price_promo)

  return {
    title,
    description: (raw.description ?? raw.descricao ?? null) ? String(raw.description ?? raw.descricao).trim() : null,
    store: String(raw.store || raw.loja || 'Loja Parceira').trim(),
    category: String(raw.category || raw.categoria || 'Geral').trim(),
    price_original,
    price_promo,
    discount_label,
    coupon: (raw.coupon ?? raw.cupom ?? null) ? String(raw.coupon ?? raw.cupom).trim() : null,
    affiliate_url,
    image_url: imgUrl,
    featured: Boolean(raw.featured ?? raw.destaque ?? false),
    status,
    expires_at: raw.expires_at || null,
    source: 'n8n' as const,
    external_id: raw.external_id ? String(raw.external_id).trim() : null,
  }
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const statusParam = req.nextUrl.searchParams.get('status')
  const p_status = statusParam && ['published', 'draft', 'expired'].includes(statusParam) ? statusParam : null
  const p_limit = Math.min(200, Math.max(1, Number(req.nextUrl.searchParams.get('limit') || 50)))

  const { data, error } = await supabaseAdmin.rpc('promocoes_admin_list', {
    p_token: getRpcToken(),
    p_status,
    p_limit,
  })
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  const rows = (data as Promocao[]) || []
  return NextResponse.json({
    success: true,
    count: rows.length,
    site_url: SITE_PROMOCOES_URL,
    whatsapp_group_url: WHATSAPP_PROMOCOES_URL,
    promocoes: rows,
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

  const isBatch =
    Array.isArray(body) ||
    (typeof body === 'object' && body !== null && Array.isArray((body as { items?: unknown[] }).items))
  const rawList: PromoPayload[] = Array.isArray(body)
    ? (body as PromoPayload[])
    : isBatch
      ? (body as { items: PromoPayload[] }).items
      : [body as PromoPayload]

  if (rawList.length === 0) {
    return NextResponse.json({ error: 'Nenhuma promoção enviada.' }, { status: 400 })
  }

  const rpcToken = getRpcToken()
  const saved: Promocao[] = []
  for (const raw of rawList) {
    let row: Awaited<ReturnType<typeof normalizeItem>>
    try {
      row = await normalizeItem(raw)
    } catch (e) {
      return NextResponse.json({ error: (e as Error).message }, { status: 400 })
    }

    const { data, error } = await supabaseAdmin.rpc('promocoes_admin_upsert', {
      p_token: rpcToken,
      p_row: row,
    })
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    if (data) saved.push(data as Promocao)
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

  const b = (await req.json()) as {
    id?: string
    external_id?: string
    status?: 'published' | 'draft' | 'expired'
    featured?: boolean
    price_promo?: string
    coupon?: string | null
  }
  if (!b.id && !b.external_id) {
    return NextResponse.json({ error: 'Informe id ou external_id.' }, { status: 400 })
  }

  const patch: Record<string, unknown> = {}
  if (b.status && ['published', 'draft', 'expired'].includes(b.status)) patch.status = b.status
  if (b.featured !== undefined) patch.featured = Boolean(b.featured)
  if (b.price_promo !== undefined) patch.price_promo = String(b.price_promo).trim()
  if (b.coupon !== undefined) patch.coupon = b.coupon ? String(b.coupon).trim() : null

  const { data, error } = await supabaseAdmin.rpc('promocoes_admin_patch', {
    p_token: getRpcToken(),
    p_id: b.id || null,
    p_external_id: b.external_id || null,
    p_patch: patch,
  })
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

  const { error } = await supabaseAdmin.rpc('promocoes_admin_delete', {
    p_token: getRpcToken(),
    p_id: id || null,
    p_external_id: externalId || null,
  })
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  revalidatePath('/promocoes')
  return NextResponse.json({ success: true })
}
