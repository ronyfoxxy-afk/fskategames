// Peças compartilhadas do padrão visual FSKATE GAMES (ver SITE_DESIGN.md).
import Link from 'next/link'
import { Bebas_Neue, Montserrat } from 'next/font/google'
import Reveal from './Reveal'
import './fskate-home.css'

const bebas = Bebas_Neue({ weight: '400', subsets: ['latin'], variable: '--font-bebas', display: 'swap' })
const mont = Montserrat({ weight: ['400', '500', '600', '700'], subsets: ['latin'], variable: '--font-mont', display: 'swap' })

export const YT = 'https://www.youtube.com/@FSKATEGAMES'
export const TIKTOK = 'https://www.tiktok.com/@fskategames'
export const ext = { target: '_blank', rel: 'noopener' } as const

export const Play = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
)

/* eslint-disable @next/next/no-img-element */
export type Page = 'home' | 'efootball' | 'videos' | 'tutoriais' | 'promocoes' | 'noticias' | 'coop' | 'outra'

export default function Shell({ children, current }: { children: React.ReactNode; current: Page }) {
  const h = current === 'home' ? '' : '/'
  const cur = (p: Page) => (current === p ? 'page' as const : undefined)
  return (
    <div className={`fsk ${bebas.variable} ${mont.variable}`}>
      <Reveal />
      <header className="top">
        <div className="wrap bar">
          <Link className="logo" href={current === 'home' ? '#topo' : '/'} aria-label="FSKATE GAMES, início"><img src="/fskate/logo.webp" alt="" />FSKATE GAMES</Link>
          <nav className="nav" aria-label="Seções">
            <Link href={`${h}#sobre`}>Sobre</Link>
            <Link href="/videos" aria-current={cur('videos')}>Vídeos</Link>
            <Link href="/tutoriais" aria-current={cur('tutoriais')}>Tutoriais</Link>
            <Link href="/promocoes" aria-current={cur('promocoes')}>Promoções</Link>
            <Link href="/noticias" aria-current={cur('noticias')}>Notícias</Link>
            <Link href="/efootball" aria-current={cur('efootball')}>eFootball</Link>
            <Link href="/coop" aria-current={cur('coop')}>Co-op</Link>
          </nav>
          <a className="btn p" href={`${YT}?sub_confirmation=1`} {...ext}>Inscreva-se</a>
        </div>
      </header>
      {children}
      <footer className="foot"><div className="wrap">
        <span className="logo"><img src="/fskate/logo.webp" alt="" />FSKATE GAMES</span>
        <nav aria-label="Rodapé">
          <Link href="/efootball">FSKATE eFootball</Link>
          <Link href="/tutoriais">Tutoriais</Link>
          <Link href="/promocoes">Promoções</Link>
          <Link href="/noticias">Notícias</Link>
          <Link href="/busca">Buscar</Link>
          <Link href="/sobre">Sobre</Link>
          <Link href="/contato">Contato</Link>
          <Link href="/privacidade">Privacidade</Link>
          <Link href="/termos">Termos</Link>
        </nav>
        <span>© 2026 FSKATE GAMES · Todos os direitos reservados</span>
      </div></footer>
    </div>
  )
}
