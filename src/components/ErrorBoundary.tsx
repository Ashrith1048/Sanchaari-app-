import { Component, type ReactNode } from 'react'
/** Keeps one broken part of a page from blanking the whole screen. */
export class ErrorBoundary extends Component<{ children: ReactNode; fallback?: ReactNode; page?: boolean }, { err: string | null }> {
  state = { err: null as string | null }
  static getDerivedStateFromError(e: unknown) { return { err: (e as Error)?.message ?? String(e) } }
  componentDidCatch(e: unknown) { console.error(e) }
  render() {
    if (this.state.err == null) return this.props.children
    if (!this.props.page) return this.props.fallback ?? null
    return (
      <div className="grid min-h-dvh place-items-center bg-night-950 p-8 text-center text-white">
        <div><p className="font-display text-3xl">Something went wrong on this screen.</p>
          <p className="mt-2 text-sm text-white/50">{this.state.err}</p>
          <button onClick={() => location.reload()} className="mt-6 rounded-xl bg-white px-5 py-3 font-bold text-black">Reload</button></div>
      </div>
    )
  }
}
