'use client'
// Peças compartilhadas do painel: chamadas à API, toast, ícones e campo de imagem.
import { createContext, useCallback, useContext, useState } from 'react'

export async function api<T = Record<string, unknown>>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init || {}
  const res = await fetch(url, {
    ...rest,
    headers: json !== undefined ? { 'Content-Type': 'application/json', ...(rest.headers || {}) } : rest.headers,
    body: json !== undefined ? JSON.stringify(json) : rest.body,
    cache: 'no-store',
  })
  if (res.status === 401) { window.location.href = `/admin-login?redirect=${encodeURIComponent(location.pathname)}`; throw new Error('Sessão expirada') }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error((data as { error?: string }).error || `Erro ${res.status}`)
  return data as T
}

type ToastFn = (msg: string, kind?: 'ok' | 'err') => void
const ToastCtx = createContext<ToastFn>(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [t, setT] = useState<{ msg: string; kind: 'ok' | 'err'; k: number } | null>(null)
  const show = useCallback<ToastFn>((msg, kind = 'ok') => {
    const k = Date.now(); setT({ msg, kind, k })
    setTimeout(() => setT(cur => (cur?.k === k ? null : cur)), 3200)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {t && <div className={`toast${t.kind === 'err' ? ' err' : ''}`} role="status">{t.msg}</div>}
    </ToastCtx.Provider>
  )
}

const P: Record<string, string> = {
  home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  posts: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5',
  plus: 'M12 5v14M5 12h14',
  video: 'M3 6h13v12H3zM16 10l5-3v10l-5-3',
  coop: 'M7 9h10a4 4 0 0 1 4 4v1a3 3 0 0 1-5.4 1.8L14 14h-4l-1.6 1.8A3 3 0 0 1 3 14v-1a4 4 0 0 1 4-4zM8 11v3M6.5 12.5h3M15.5 12h.01M17.5 13.5h.01',
  ai: 'M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M6 18l2-2M16 8l2-2M9 9h6v6H9z',
  site: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.7 3.5 5.7 3.5 9s-1 6.3-3.5 9c-2.5-2.7-3.5-5.7-3.5-9s1-6.3 3.5-9z',
  out: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
  menu: 'M4 7h16M4 12h16M4 17h16',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  copy: 'M8 8h12v12H8zM4 16V4h12',
  refresh: 'M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5',
  check: 'M5 12l5 5 9-10',
  ext: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  tag: 'M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V4h9l8.6 8.6a2 2 0 0 1 0 2.8zM7.5 8.5h.01',
}
export function Ic({ n }: { n: keyof typeof P | string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>
}

/* eslint-disable @next/next/no-img-element */
export function ImageField({ value, onChange, label = 'Imagem de capa', hint }: { value: string; onChange: (v: string) => void; label?: string; hint?: string }) {
  const [up, setUp] = useState(false)
  const toast = useToast()
  async function upload(f: File) {
    setUp(true)
    try {
      const fd = new FormData(); fd.append('file', f)
      const d = await api<{ url: string }>('/api/admin/upload', { method: 'POST', body: fd })
      onChange(d.url); toast('Imagem enviada')
    } catch (e) { toast((e as Error).message, 'err') }
    setUp(false)
  }
  return (
    <div className="field">
      <span>{label}</span>
      <input className="inp" placeholder="Cole um link https://… ou envie abaixo" value={value} onChange={e => onChange(e.target.value)} />
      <label className="drop">
        <input type="file" accept="image/*" onChange={e => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = '' }} />
        {up ? <span className="spin" /> : <span>Clique ou arraste uma imagem (até 5 MB)</span>}
      </label>
      {hint && <small>{hint}</small>}
      {value && <img className="preview-img" src={value} alt="" />}
    </div>
  )
}

export function fmtData(d: string | null | undefined) {
  if (!d) return ''
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(d))
}
