import { Link, useLocation } from 'react-router-dom'
import Logo from '../components/ui/Logo.jsx'
import { ArrowLeft } from 'lucide-react'

export default function DashboardLayout({ title, navItems, children }) {
  const location = useLocation()

  return (
    <div className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <div className="dashboard-sidebar-header">
          <Link to="/"><Logo size={26} /></Link>
        </div>
        <span className="dashboard-sidebar-label">{title}</span>
        <nav className="dashboard-nav">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = location.pathname === item.to
            return (
              <Link key={item.to} to={item.to} className={`dashboard-nav-link ${active ? 'active' : ''}`}>
                <Icon size={17} />
                {item.label}
                {item.count > 0 && <span className="tab-count">{item.count}</span>}
              </Link>
            )
          })}
        </nav>
        <Link to="/" className="dashboard-sidebar-back">
          <ArrowLeft size={15} /> Voltar ao site
        </Link>
      </aside>
      <main className="dashboard-main">{children}</main>
    </div>
  )
}
