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
