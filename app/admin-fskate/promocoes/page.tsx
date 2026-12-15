'use client'

import { useCallback, useEffect, useState } from 'react'
import { api, fmtData, Ic, ImageField, useToast } from '../_ui/ui'
import {
  PROMO_CATEGORIES,
  SITE_PROMOCOES_URL,
  WHATSAPP_PROMOCOES_URL,
  type Promocao,
} from '@/lib/promocoes'

const EMPTY = {
  id: '',
  title: '',
  description: '',
  store: 'Amazon',
  category: 'Periféricos',
  price_original: '',
  price_promo: '',
  discount_label: '',
  coupon: '',
  affiliate_url: '',
  image_url: '',
  featured: false,
  status: 'published' as 'published' | 'draft' | 'expired',
}

const N8N_EXAMPLE = JSON.stringify(
  {
    external_id: 'amazon-B09XYZ123',
    title: 'Headset Gamer HyperX Cloud II',
    description: 'Som 7.1 surround, microfone removível e estrutura em alumínio.',
    store: 'Amazon',
    category: 'Periféricos',
    price_original: 'R$ 599,90',
    price_promo: 'R$ 349,90',
    discount_label: '42% OFF',
    coupon: 'GAMER10',
    affiliate_url: 'https://amzn.to/SEU_LINK_AQUI',
    image_url: 'https://m.media-amazon.com/images/I/exemplo.jpg',
    featured: true,
    status: 'published',
  },
  null,
  2
)

export default function AdminPromocoesPage() {
  const toast = useToast()
  const [list, setList] = useState<Promocao[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [showN8n, setShowN8n] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await api<{ promocoes: Promocao[] }>('/api/admin/promocoes')
      setList(d.promocoes || [])
    } catch (e) {
      toast((e as Error).message, 'err')
    }
    setLoading(false)
  }, [toast])

  useEffect(() => {
    load()
  }, [load])

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    if (!form.title.trim() || !form.price_promo.trim() || !form.affiliate_url.trim()) {
      toast('Preencha título, preço promocional e link promocional.', 'err')
      return
    }
    setSaving(true)
    try {
      const method = form.id ? 'PATCH' : 'POST'
      await api('/api/admin/promocoes', { method, json: form })
      toast(form.id ? 'Promoção atualizada!' : 'Promoção publicada no site!')
      setForm(EMPTY)
      await load()
    } catch (err) {
      toast((err as Error).message, 'err')
    }
    setSaving(false)
  }

  async function toggleStatus(p: Promocao) {
    const next = p.status === 'published' ? 'expired' : 'published'
    try {
      await api('/api/admin/promocoes', { method: 'PATCH', json: { id: p.id, status: next } })
      toast(next === 'published' ? 'Promoção reativada' : 'Promoção marcada como expirada')
      await load()
    } catch (e) {
      toast((e as Error).message, 'err')
    }
  }

  async function toggleFeatured(p: Promocao) {
    try {
      await api('/api/admin/promocoes', { method: 'PATCH', json: { id: p.id, featured: !p.featured } })
      toast(!p.featured ? 'Marcada como destaque' : 'Destaque removido')
      await load()
    } catch (e) {
      toast((e as Error).message, 'err')
    }
  }

  async function remover(p: Promocao) {
    if (!confirm(`Apagar a promoção "${p.title}"?`)) return
    try {
      await api(`/api/admin/promocoes?id=${encodeURIComponent(p.id)}`, { method: 'DELETE' })
      toast('Promoção removida')
      await load()
    } catch (e) {
      toast((e as Error).message, 'err')
    }
  }

  function editar(p: Promocao) {
    setForm({
      id: p.id,
      title: p.title,
      description: p.description || '',
      store: p.store,
      category: p.category,
      price_original: p.price_original || '',
      price_promo: p.price_promo,
      discount_label: p.discount_label || '',
      coupon: p.coupon || '',
      affiliate_url: p.affiliate_url,
      image_url: p.image_url || '',
      featured: p.featured,
      status: p.status,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function copiar(txt: string, label: string) {
    navigator.clipboard?.writeText(txt).catch(() => {})
    toast(`${label} copiado!`)
  }

  const ativas = list.filter(p => p.status === 'published').length
  const totalCliques = list.reduce((acc, p) => acc + (p.clicks || 0), 0)

  return (
    <div className="stack">
      <div className="ph">
        <div>
          <h1>Promoções Gamer</h1>
          <p>Gerencie ofertas promocionais do site e conecte seu fluxo automático do n8n.</p>
        </div>
        <div className="acts">
          <button type="button" className="btn sm" onClick={() => setShowN8n(v => !v)}>
            <Ic n="ai" />{showN8n ? 'Ocultar n8n' : 'Integração n8n'}
          </button>
          <a className="btn sm" href="/promocoes" target="_blank" rel="noopener">
            <Ic n="ext" />Ver página pública
          </a>
        </div>
      </div>

      <div className="grid3">
        <div className="card stat"><b>{ativas}</b><span>Ofertas ativas no site</span></div>
        <div className="card stat"><b>{totalCliques}</b><span>Cliques em ofertas</span></div>
        <div className="card stat"><b>{list.filter(p => p.source === 'n8n').length}</b><span>Recebidas via n8n</span></div>
      </div>

      {showN8n && (
        <div className="card pad stack">
          <h2 className="t" style={{ margin: 0 }}>Webhook / API para n8n</h2>
          <div className="row">
            <code className="url">POST https://fskategames.vercel.app/api/automation/promocoes</code>
            <button type="button" className="btn sm" onClick={() => copiar('https://fskategames.vercel.app/api/automation/promocoes', 'Endpoint n8n')}>
              <Ic n="copy" />Copiar URL
            </button>
          </div>
          <div className="row">
            <code className="url">Header: x-automation-secret: {'<ADMIN_SECRET>'}</code>
            <code className="url">Grupo WhatsApp: {WHATSAPP_PROMOCOES_URL}</code>
          </div>
          <p style={{ margin: 0, color: 'var(--mut)', fontSize: 13 }}>
            Aceita 1 objeto JSON ou lote <code>{'{ "items": [...] }'}</code>. Se enviar <code>external_id</code>, faz upsert sem duplicar e devolve <code>whatsapp_message</code> pronta para disparar direto no grupo!
          </p>
          <pre style={{ margin: 0, padding: 14, borderRadius: 12, background: 'var(--bg2)', overflow: 'auto', fontSize: 12 }}>
            {N8N_EXAMPLE}
          </pre>
          <div className="row">
            <button type="button" className="btn sm" onClick={() => copiar(N8N_EXAMPLE, 'JSON de exemplo')}>
              <Ic n="copy" />Copiar JSON
            </button>
            <button type="button" className="btn sm" onClick={() => copiar(SITE_PROMOCOES_URL, 'Link /promocoes')}>
              <Ic n="copy" />Copiar link /promocoes
            </button>
          </div>
        </div>
      )}

      <form className="card pad stack" onSubmit={salvar}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2 className="t" style={{ margin: 0 }}>{form.id ? 'Editar promoção' : 'Nova promoção manual'}</h2>
          {form.id && (
            <button type="button" className="btn sm ghost" onClick={() => setForm(EMPTY)}>
              Cancelar edição
            </button>
          )}
        </div>

        <div className="grid2">
          <label className="field">
            <span>Produto / Título *</span>
            <input className="inp" required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Ex.: Headset HyperX Cloud II" />
          </label>
          <label className="field">
            <span>Link promocional / afiliado *</span>
            <input className="inp" required type="url" value={form.affiliate_url} onChange={e => setForm({ ...form, affiliate_url: e.target.value })} placeholder="https://amzn.to/..." />
          </label>
        </div>

        <div className="grid4">
          <label className="field">
            <span>Loja</span>
            <input className="inp" value={form.store} onChange={e => setForm({ ...form, store: e.target.value })} placeholder="Amazon, Kabum, Shopee..." />
          </label>
          <label className="field">
            <span>Categoria</span>
            <select className="sel" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
              {PROMO_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Preço antigo (opcional)</span>
            <input className="inp" value={form.price_original} onChange={e => setForm({ ...form, price_original: e.target.value })} placeholder="R$ 599,90" />
          </label>
          <label className="field">
            <span>Preço promocional *</span>
            <input className="inp" required value={form.price_promo} onChange={e => setForm({ ...form, price_promo: e.target.value })} placeholder="R$ 349,90" />
          </label>
        </div>

        <div className="grid3">
          <label className="field">
            <span>Selo de desconto</span>
            <input className="inp" value={form.discount_label} onChange={e => setForm({ ...form, discount_label: e.target.value })} placeholder="42% OFF" />
          </label>
          <label className="field">
            <span>Cupom (opcional)</span>
            <input className="inp" value={form.coupon} onChange={e => setForm({ ...form, coupon: e.target.value })} placeholder="FSKATE10" />
          </label>
          <label className="field">
            <span>Status</span>
            <select className="sel" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as 'published' | 'draft' | 'expired' })}>
              <option value="published">Publicada</option>
              <option value="draft">Rascunho</option>
              <option value="expired">Expirada</option>
            </select>
          </label>
        </div>

        <label className="field">
          <span>Resumo curto (opcional)</span>
          <input className="inp" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Por que essa oferta vale a pena..." />
        </label>

        <ImageField label="Imagem do produto (opcional)" value={form.image_url} onChange={v => setForm({ ...form, image_url: v })} />

        <div className="row" style={{ justifyContent: 'space-between' }}>
          <label className="row" style={{ cursor: 'pointer', fontSize: 14 }}>
            <input type="checkbox" checked={form.featured} onChange={e => setForm({ ...form, featured: e.target.checked })} />
            <span>Destacar no topo da página</span>
          </label>
          <button type="submit" className="btn p" disabled={saving}>
            {saving ? <span className="spin" /> : <Ic n="check" />}
            {form.id ? 'Salvar alterações' : 'Publicar promoção'}
          </button>
        </div>
      </form>

      <div className="card">
        <div className="pad" style={{ borderBottom: '1px solid var(--line)' }}>
          <h2 className="t" style={{ margin: 0 }}>Promoções cadastradas ({list.length})</h2>
        </div>
        {loading ? (
          <div className="empty">Carregando promoções…</div>
        ) : list.length === 0 ? (
          <div className="empty">Nenhuma promoção cadastrada ainda. Use o formulário acima ou conecte o n8n!</div>
        ) : (
          <div className="list">
            {list.map(p => (
              <div className="item" key={p.id}>
                <div className="thumb" style={p.image_url ? { backgroundImage: `url(${p.image_url})` } : undefined} />
                <div className="tt">
                  <b>{p.title}</b>
                  <div className="meta">
                    <span className={`pill ${p.status === 'published' ? 'ok' : p.status === 'expired' ? 'off' : 'warn'}`}>
                      <i />{p.status === 'published' ? 'Ativa' : p.status === 'expired' ? 'Expirada' : 'Rascunho'}
                    </span>
                    <span className="pill">{p.store}</span>
                    <span className="pill">{p.price_promo}</span>
                    {p.coupon && <span className="pill">Cupom: {p.coupon}</span>}
                    {p.source === 'n8n' && <span className="pill hot">n8n</span>}
                    <span>{p.clicks || 0} cliques · {fmtData(p.created_at)}</span>
                  </div>
                </div>
                <div className="ac">
                  <button type="button" className="btn iconbtn" title="Destaque" onClick={() => toggleFeatured(p)} style={p.featured ? { borderColor: 'var(--red)', color: 'var(--red)' } : undefined}>
                    <Ic n="star" />
                  </button>
                  <button type="button" className="btn iconbtn" title={p.status === 'published' ? 'Marcar como expirada' : 'Reativar'} onClick={() => toggleStatus(p)}>
                    <Ic n="eye" />
                  </button>
                  <button type="button" className="btn iconbtn" title="Editar" onClick={() => editar(p)}>
                    <Ic n="edit" />
                  </button>
                  <button type="button" className="btn iconbtn danger" title="Apagar" onClick={() => remover(p)}>
                    <Ic n="trash" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
