import { useState, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { Search, X, Clock, TrendingUp, Users2, Gamepad2 } from 'lucide-react'
import { GAMES, PLATAFORMAS_REDES_SOCIAIS } from '../../data/categoryTree.js'
import { useApp } from '../../context/AppContext.jsx'

const FALLBACK_PALETTE = ['#5B3FA0', '#2F8F6B', '#B8860B', '#C0392B', '#2E6F9E', '#8E44AD', '#3A6B35']

function fallbackColor(name) {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) % FALLBACK_PALETTE.length
  return FALLBACK_PALETTE[hash]
}

function CategoryTile({ item, onSelect, theme }) {
  const [imgFailed, setImgFailed] = useState(false)

  const logoSrc = item.logoLocal
    ? item.logoLocal
    : item.logoDomain && !imgFailed
    ? `https://logo.clearbit.com/${item.logoDomain}?size=80`
    : null

  const iconBg = logoSrc
    ? theme === 'dark'
      ? (item.logoBg || '#1a1a2e')
      : (item.logoBgLight || '#f0f0f0')
    : fallbackColor(item.name)

  return (
    <button type="button" className="cat-tile" onClick={() => onSelect(item)}>
      <span className="cat-tile-icon" style={{ background: iconBg }}>
        {logoSrc ? (
          <img src={logoSrc} alt="" loading="lazy" onError={() => setImgFailed(true)} />
        ) : (
          item.name.slice(0, 1).toUpperCase()
        )}
      </span>
      <span className="cat-tile-label">{item.name}</span>
    </button>
  )
}

const SIDEBAR_ITEMS = [
  { id: 'recentes', label: 'Recentes', icon: Clock },
  { id: 'redes', label: 'Redes Sociais', icon: Users2 },
  { id: 'jogos', label: 'Jogos', icon: Gamepad2 },
  { id: 'popular', label: 'Popular', icon: TrendingUp },
]

export default function CategoriesModal({ onClose }) {
  const [query, setQuery] = useState('')
  const [sidebar, setSidebar] = useState('redes')
  const [ordem, setOrdem] = useState('popular') // 'popular' | 'az'
  const navigate = useNavigate()
  const { theme } = useApp()

  const q = query.trim().toLowerCase()

  // Monta a lista base conforme seleção da sidebar
  const baseItems = useMemo(() => {
    if (sidebar === 'recentes') return []
    if (sidebar === 'redes') return PLATAFORMAS_REDES_SOCIAIS.map(p => ({ ...p, _tipo: 'rede' }))
    if (sidebar === 'jogos') return GAMES.map(g => ({ ...g, _tipo: 'jogo' }))
    // popular: redes sociais primeiro, depois jogos
    return [
      ...PLATAFORMAS_REDES_SOCIAIS.map(p => ({ ...p, _tipo: 'rede' })),
      ...GAMES.map(g => ({ ...g, _tipo: 'jogo' })),
    ]
  }, [sidebar])

  // Aplica busca e ordenação
  const items = useMemo(() => {
    let list = q ? baseItems.filter(i => i.name.toLowerCase().includes(q)) : baseItems
    if (ordem === 'az') list = [...list].sort((a, b) => a.name.localeCompare(b.name))
    return list
  }, [baseItems, q, ordem])

  function handleSelect(item) {
    navigate(`/explorar?categoria=${item.id}`)
    onClose()
  }

  // Título do modal conforme seleção
  const titulo = sidebar === 'redes' ? 'Redes Sociais'
    : sidebar === 'jogos' ? 'Todos os Jogos'
    : sidebar === 'recentes' ? 'Recentes'
    : 'Categorias'

  const icone = sidebar === 'redes' ? <Users2 size={22} />
    : sidebar === 'jogos' ? <Gamepad2 size={22} />
    : sidebar === 'recentes' ? <Clock size={22} />
    : <TrendingUp size={22} />

  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div className="catmodal" onClick={e => e.stopPropagation()}>

        {/* Sidebar */}
        <div className="catmodal-sidebar">
          <p className="catmodal-sidebar-label">CATEGORIAS</p>
          {SIDEBAR_ITEMS.map(item => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                className={`catmodal-sidebar-item ${sidebar === item.id ? 'active' : ''}`}
                onClick={() => { setSidebar(item.id); setQuery('') }}
              >
                <Icon size={15} /> {item.label}
              </button>
            )
          })}
        </div>

        {/* Conteúdo */}
        <div className="catmodal-content">

          {/* Header */}
          <div className="catmodal-header">
            <div className="catmodal-title">
              {icone}
              <h2>{titulo}</h2>
            </div>
            <button type="button" className="catmodal-close" onClick={onClose} aria-label="Fechar">
              <X size={20} />
            </button>
          </div>

          {/* Busca */}
          <div className="catmodal-search">
            <Search size={16} />
            <input
              type="search"
              autoFocus
              placeholder={sidebar === 'jogos' ? 'Procurar jogos...' : sidebar === 'redes' ? 'Procurar redes sociais...' : 'Procurar...'}
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>

          {/* Abas Popular / A-Z */}
          {sidebar !== 'recentes' && (
            <div className="catmodal-tabs">
              <button className={`catmodal-tab ${ordem === 'popular' ? 'active' : ''}`} onClick={() => setOrdem('popular')}>
                Popular
              </button>
              <button className={`catmodal-tab ${ordem === 'az' ? 'active' : ''}`} onClick={() => setOrdem('az')}>
                A-Z
              </button>
            </div>
          )}

          {/* Grade */}
          <div className="catmodal-body">
            {sidebar === 'recentes' ? (
              <p className="catmodal-empty">Você ainda não visitou nenhuma categoria.</p>
            ) : items.length === 0 ? (
              <p className="catmodal-empty">Nenhum resultado para "{query}".</p>
            ) : (
              <div className="catmodal-grid">
                {items.map(item => (
                  <CategoryTile key={item.id} item={item} onSelect={handleSelect} theme={theme} />
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>,
    document.body
  )
}
