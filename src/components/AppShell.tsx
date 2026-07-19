import type { ReactNode } from 'react'
import { BarChart3, BookOpen, Compass, ScanLine, UserRound } from 'lucide-react'

export type AppView = 'ranking' | 'discover' | 'scanner' | 'journal' | 'profile'

interface AppShellProps {
  view: AppView
  onViewChange: (view: AppView) => void
  children: ReactNode
}

const NAV_ITEMS = [
  { id: 'ranking', label: '榜单', icon: BarChart3, primary: false },
  { id: 'discover', label: '发现', icon: Compass, primary: false },
  { id: 'scanner', label: '扫码', icon: ScanLine, primary: true },
  { id: 'journal', label: '记录', icon: BookOpen, primary: false },
  { id: 'profile', label: '我的', icon: UserRound, primary: false },
] as const

export function AppShell({ view, onViewChange, children }: AppShellProps) {
  return (
    <div className="app-shell">
      <aside className="side-nav" aria-label="主导航">
        <button className="brand-mark" onClick={() => onViewChange('ranking')} aria-label="回到饮见榜单">
          <span>饮</span>
          <strong>饮见</strong>
        </button>
        <nav className="side-nav__items">
          {NAV_ITEMS.map(({ id, label, icon: Icon, primary }) => (
            <button
              key={id}
              className={`nav-item ${view === id ? 'is-active' : ''} ${primary ? 'is-primary' : ''}`}
              onClick={() => onViewChange(id)}
              aria-current={view === id ? 'page' : undefined}
            >
              <Icon size={20} strokeWidth={2} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="side-nav__edition">CATALOG<br />2026.07</div>
      </aside>

      <main className="app-main">{children}</main>

      <nav className="bottom-nav" aria-label="主导航">
        {NAV_ITEMS.map(({ id, label, icon: Icon, primary }) => (
          <button
            key={id}
            className={`bottom-nav__item ${view === id ? 'is-active' : ''} ${primary ? 'is-primary' : ''}`}
            onClick={() => onViewChange(id)}
            aria-current={view === id ? 'page' : undefined}
          >
            <span className="bottom-nav__icon"><Icon size={primary ? 25 : 21} strokeWidth={2.2} /></span>
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
