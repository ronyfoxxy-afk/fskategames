'use client'

import { useMemo, useState } from 'react'
import type { Promocao } from '@/lib/promocoes'

/* eslint-disable @next/next/no-img-element */
export default function PromoGrid({ promocoes }: { promocoes: Promocao[] }) {
  const [cat, setCat] = useState<string>('Todas')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const categories = useMemo(() => {
    const unique = Array.from(new Set(promocoes.map(p => p.category).filter(Boolean)))
    return ['Todas', ...unique]
  }, [promocoes])

  const filtered = useMemo(() => {
    if (cat === 'Todas') return promocoes
    return promocoes.filter(p => p.category === cat)
  }, [promocoes, cat])

  function copyCoupon(id: string, coupon: string) {
    navigator.clipboard?.writeText(coupon).catch(() => {})
    setCopiedId(id)
    setTimeout(() => setCopiedId(cur => (cur === id ? null : cur)), 2200)
  }

  function trackClick(id: string) {
    fetch('/api/promocoes/click', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
      keepalive: true,
    }).catch(() => {})
  }

  if (promocoes.length === 0) {
    return (
      <div className="card empty">
        Novas ofertas gamer estão chegando em breve! Entre no grupo do WhatsApp acima para receber os alertas em tempo real assim que a próxima promoção cair.
      </div>
    )
  }

  return (
    <>
      {categories.length > 2 && (
        <div className="filters" role="group" aria-label="Filtrar promoções por categoria">
          {categories.map(c => (
            <button
              key={c}
              type="button"
              aria-pressed={cat === c}
              onClick={() => setCat(c)}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      <div className="grid">
        {filtered.map(p => (
          <article className={`card promo-card${p.featured ? ' hot' : ''}`} key={p.id}>
            <div className="promo-im">
              {p.image_url ? (
                <img src={p.image_url} alt={p.title} loading="lazy" referrerPolicy="no-referrer" />
              ) : (
                <div className="promo-ph">FSKATE GAMES</div>
              )}
              <div className="promo-badges">
                {p.discount_label && <span className="pill hot">{p.discount_label}</span>}
                <span className="pill">{p.store}</span>
              </div>
            </div>

            <div className="promo-body">
              <div className="promo-meta">
                <span className="tag">{p.category}</span>
                {p.featured && <span className="tag promo-star">Destaque</span>}
              </div>

              <h3 className="promo-title">{p.title}</h3>
              {p.description && <p className="promo-desc">{p.description}</p>}

              <div className="promo-prices">
                {p.price_original && <span className="promo-old">{p.price_original}</span>}
                <strong className="promo-now">{p.price_promo}</strong>
              </div>

              {p.coupon && (
                <button
                  type="button"
                  className="promo-coupon"
                  onClick={() => copyCoupon(p.id, p.coupon!)}
                  title="Clique para copiar o cupom"
                >
                  <span>Cupom: <b>{p.coupon}</b></span>
                  <small>{copiedId === p.id ? 'Copiado!' : 'Copiar'}</small>
                </button>
              )}

              <a
                className="btn p promo-cta"
                href={p.affiliate_url}
                target="_blank"
                rel="noopener sponsored"
                onClick={() => trackClick(p.id)}
              >
                Pegar Promoção
              </a>
            </div>
          </article>
        ))}
      </div>
    </>
  )
}
