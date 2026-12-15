// Biblioteca compartilhada da área de Promoções Gamer (FSKATE GAMES).
import { supabase } from './supabase'

export const SITE_PROMOCOES_URL = 'https://fskategames.vercel.app/promocoes'
export const WHATSAPP_PROMOCOES_URL = 'https://chat.whatsapp.com/HnAF7ZhnXpo1JzDxIvlRs3'

export const PROMO_CATEGORIES = [
  'Periféricos',
  'Hardware',
  'Jogos',
  'Consoles',
  'Setup',
  'Geral',
] as const

export type Promocao = {
  id: string
  title: string
  description: string | null
  store: string
  category: string
  price_original: string | null
  price_promo: string
  discount_label: string | null
  coupon: string | null
  affiliate_url: string
  image_url: string | null
  featured: boolean
  status: 'published' | 'draft' | 'expired'
  expires_at: string | null
  clicks: number
  source: 'manual' | 'n8n'
  external_id: string | null
  created_at: string
  updated_at: string
}

export async function getPromocoesPublicas(limit = 60): Promise<Promocao[]> {
  try {
    const nowIso = new Date().toISOString()
    const { data } = await supabase
      .from('promocoes')
      .select('*')
      .eq('status', 'published')
      .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
      .order('featured', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(limit)
    return (data as Promocao[]) || []
  } catch {
    return []
  }
}

export function normalizarUrlPromocao(raw: string | null | undefined): string | null {
  const s = String(raw || '').trim()
  if (!s) return null
  try {
    const u = new URL(s)
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null
    return u.toString()
  } catch {
    return null
  }
}

/** Converte valor numérico (ex.: "119.9" ou "199,90") em número para cálculo de desconto. */
function parsePrecoNumero(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined) return null
  const s = String(raw).replace(/R\$/gi, '').trim()
  if (!s) return null
  // Se vier formato brasileiro 1.299,90 -> 1299.90
  const normalized = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s
  const n = Number(normalized)
  return Number.isFinite(n) && n > 0 ? n : null
}

/** Formata preço numérico puro ("119.9" / 79) para "R$ 119,90"; mantém texto já formatado. */
export function formatarPrecoBRL(raw: string | number | null | undefined): string | null {
  if (raw === null || raw === undefined) return null
  const s = String(raw).trim()
  if (!s) return null
  if (/R\$/i.test(s)) return s
  const n = parsePrecoNumero(s)
  if (n === null) return s
  return 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/** Calcula selo de desconto automático ("40% OFF") quando price_original > price_promo. */
export function calcularDescontoAuto(
  priceOriginal: string | number | null | undefined,
  pricePromo: string | number | null | undefined
): string | null {
  const orig = parsePrecoNumero(priceOriginal)
  const promo = parsePrecoNumero(pricePromo)
  if (!orig || !promo || orig <= promo) return null
  const pct = Math.round(((orig - promo) / orig) * 100)
  return pct >= 5 && pct <= 95 ? `${pct}% OFF` : null
}

/**
 * Busca automaticamente a imagem oficial do produto seguindo o link promocional/afiliado
 * (suporta Mercado Livre meli.la, Amazon amzn.to, Kabum, Shopee, Terabyte, Steam, Nuuvem etc.).
 */
export async function extrairImagemDoLink(affiliateUrl: string): Promise<string | null> {
  const cleanUrl = normalizarUrlPromocao(affiliateUrl)
  if (!cleanUrl) return null

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 7000)

  try {
    const res = await fetch(cleanUrl, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8',
      },
    })
    if (!res.ok) return null
    const html = (await res.text()).slice(0, 300_000)

    const patterns = [
      /<meta[^>]+(?:property|name)=["']og:image:secure_url["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']og:image:secure_url["']/i,
      /<meta[^>]+(?:property|name)=["']og:image["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']og:image["']/i,
      /<meta[^>]+(?:property|name)=["']twitter:image(?::src)?["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']twitter:image(?::src)?["']/i,
      /(https:\/\/http2\.mlstatic\.com\/D_NQ_NP_[^"'\s<>]+?\.(?:webp|jpg|jpeg|png))/i,
      /"image"\s*:\s*"(https?:\/\/[^"\\]+?\.(?:webp|jpg|jpeg|png)[^"\\]*)"/i,
    ]

    for (const rx of patterns) {
      const m = html.match(rx)
      if (m?.[1]) {
        const candidate = m[1].replace(/&amp;/g, '&').trim()
        const valid = normalizarUrlPromocao(candidate)
        if (valid && !/logo|favicon|sprite|placeholder/i.test(valid)) {
          return valid
        }
      }
    }
    return null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

export function formatarMensagemWhatsApp(p: {
  title: string
  store?: string | null
  price_original?: string | null
  price_promo: string
  discount_label?: string | null
  coupon?: string | null
  affiliate_url: string
}): string {
  const linhas: string[] = []
  linhas.push(`🔥 *OFERTA GAMER — FSKATE GAMES*`)
  linhas.push(``)
  linhas.push(`🎮 *${p.title}*`)
  if (p.store) linhas.push(`🏪 Loja: ${p.store}`)
  if (p.price_original) {
    linhas.push(`💸 De ~${p.price_original}~ por *${p.price_promo}*${p.discount_label ? ` (${p.discount_label})` : ''}`)
  } else {
    linhas.push(`💸 Por *${p.price_promo}*${p.discount_label ? ` (${p.discount_label})` : ''}`)
  }
  if (p.coupon) linhas.push(`🎟️ Cupom: \`${p.coupon}\``)
  linhas.push(``)
  linhas.push(`🛒 Link da oferta: ${p.affiliate_url}`)
  linhas.push(`🌐 Todas as ofertas no site: ${SITE_PROMOCOES_URL}`)
  return linhas.join('\n')
}
