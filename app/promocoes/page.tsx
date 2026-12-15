// Área oficial de Promoções Gamer FSKATE GAMES (integrada com n8n e Grupo WhatsApp).
import type { Metadata } from 'next'
import Shell, { ext } from '@/components/fskate/Shell'
import PromoGrid from './PromoGrid'
import { getPromocoesPublicas, WHATSAPP_PROMOCOES_URL } from '@/lib/promocoes'

export const revalidate = 120

export const metadata: Metadata = {
  title: 'Promoções Gamer · FSKATE GAMES',
  description: 'Ofertas selecionadas de periféricos, hardware, consoles, jogos e setup gamer com cupom e alertas ao vivo no grupo do WhatsApp do FSKATE GAMES.',
}

export default async function PromocoesPage() {
  const promocoes = await getPromocoesPublicas(60)
  return (
    <Shell current="promocoes">
      <header className="wrap ph">
        <p className="kick">Ofertas selecionadas · Atualizadas diariamente</p>
        <h1>Promoções Gamer</h1>
        <p>
          Periféricos, hardware, jogos e itens de setup com preço verificado. Comprando pelos links abaixo você paga o mesmo (ou menos) e ainda apoia o canal FSKATE GAMES.
        </p>
      </header>

      <section className="wrap sec">
        <div className="card promo-wa">
          <div>
            <p className="kick">Alertas em tempo real</p>
            <h2>Grupo Oficial de Promoções Gamer no WhatsApp</h2>
            <p>
              As melhores quedas de preço e cupons relâmpago saem primeiro no grupo do WhatsApp — entre grátis e não perca nenhuma oferta de periféricos, PC gamer e consoles.
            </p>
          </div>
          <div className="acts">
            <a className="btn p" href={WHATSAPP_PROMOCOES_URL} {...ext}>
              Entrar no Grupo de Promoções
            </a>
          </div>
        </div>
      </section>

      <section className="wrap sec">
        <div className="head">
          <h2 style={{ margin: 0 }}>Ofertas ativas ({promocoes.length})</h2>
        </div>
        <PromoGrid promocoes={promocoes} />
        <p className="promo-note">
          Aviso de transparência: preços, estoque e cupons podem mudar a qualquer momento nas lojas parceiras. Alguns links desta página são links promocionais/afiliados que ajudam a manter o canal e o site FSKATE GAMES.
        </p>
      </section>
    </Shell>
  )
}
