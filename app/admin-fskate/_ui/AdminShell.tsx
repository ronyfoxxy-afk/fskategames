'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { Ic, ToastProvider } from './ui'

const NAV = [
  { href: '/admin-fskate', label: 'Painel', ic: 'home' },
  { href: '/admin-fskate/posts', label: 'Publicações', ic: 'posts' },
  { href: '/admin-fskate/posts/novo', label: 'Nova publicação', ic: 'plus' },
  { href: '/admin-fskate/videos', label: 'Vídeos do canal', ic: 'video' },
  { href: '/admin-fskate/promocoes', label: 'Promoções', ic: 'tag' },
  { href: '/admin-fskate/coop', label: 'Fila Co-op', ic: 'coop' },
  { href: '/admin-fskate/youtube', label: 'Radar IA', ic: 'ai' },
]

/* eslint-disable @next/next/no-img-element */
export default function AdminShell({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  const active = (href: string) => href === '/admin-fskate' ? path === href
    : href === '/admin-fskate/posts' ? path.startsWith(href) && !path.endsWith('/novo')
    : path.startsWith(href)

  async function sair() {
    await fetch('/api/admin-auth', { method: 'DELETE' })
    window.location.href = '/admin-login'
  }

  const brand = <span className="brand"><img src="/fskate/logo.webp" alt="" /><span>FSKATE<small>Painel</small></span></span>

  return (
    <ToastProvider>
      <div className="shell">
        <aside className={`side${open ? ' open' : ''}`} onClick={e => { if ((e.target as HTMLElement).closest('a')) setOpen(false) }}>
          {brand}
          <nav className="nav" aria-label="Painel">
            {NAV.map(n => <Link key={n.href} href={n.href} aria-current={active(n.href) ? 'page' : undefined}><Ic n={n.ic} />{n.label}</Link>)}
            <div className="sep" />
            <a href="/" target="_blank" rel="noopener"><Ic n="site" />Ver o site</a>
          </nav>
          <div className="nav foot"><button onClick={sair}><Ic n="out" />Sair</button></div>
        </aside>
        <div>
          <div className="topbar">
            <button className="btn iconbtn ghost" aria-label="Abrir menu" title="Abrir menu" onClick={() => setOpen(true)}><Ic n="menu" /></button>
            {brand}
          </div>
          {open && <div style={{ position: 'fixed', inset: 0, zIndex: 50 }} onClick={() => setOpen(false)} />}
          <main className="main">{children}</main>
        </div>
      </div>
    </ToastProvider>
  )
}
