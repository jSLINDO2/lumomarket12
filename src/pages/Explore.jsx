import { useMemo, useState, useEffect } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Search, ChevronDown, X, SlidersHorizontal, Trash2 } from 'lucide-react'
import ProductCard from '../components/product/ProductCard.jsx'
import { useProducts } from '../hooks/useProducts.js'
import { GAMES, PLATAFORMAS_REDES_SOCIAIS } from '../data/categoryTree.js'

const SORT_OPTIONS = [
  { id: 'relevance', label: 'Destaques' },
  { id: 'price-asc', label: 'Menor preço' },
  { id: 'price-desc', label: 'Maior preço' },
  { id: 'newest', label: 'Mais recentes' },
]

const CATEGORIAS = [
  { id: 'all', label: 'Todos' },
  { id: 'redes_sociais', label: 'Redes Sociais' },
  { id: 'jogos', label: 'Jogos' },
  ...GAMES.map(g => ({ id: g.id, label: g.name })),
  ...PLATAFORMAS_REDES_SOCIAIS.filter(p => p.id !== 'outras_redes').map(p => ({ id: p.id, label: p.name })),
]

export default function Explore() {
  const { products, loading } = useProducts()
  const [searchParams, setSearchParams] = useSearchParams()

  const [busca, setBusca] = useState(searchParams.get('q') || '')
  const [categoria, setCategoria] = useState(searchParams.get('categoria') || 'all')
  const [sort, setSort] = useState('relevance')
  const [priceMax, setPriceMax] = useState(10000)
  const [avalMin, setAvalMin] = useState(0)

  useEffect(() => {
    const q = searchParams.get('q')
    const cat = searchParams.get('categoria')
    if (q) setBusca(q)
    if (cat) setCategoria(cat)
  }, [searchParams])

  const maxPrecoReal = useMemo(() => {
    if (!products.length) return 10000
    return Math.ceil(Math.max(...products.map(p => Number(p.preco || 0))))
  }, [products])

  const filtered = useMemo(() => {
    let list = products.filter(p => {
      if (busca && !p.titulo.toLowerCase().includes(busca.toLowerCase())) return false

      if (categoria === 'redes_sociais') {
        const ids = PLATAFORMAS_REDES_SOCIAIS.map(pl => pl.id)
        if (!ids.includes(p.categoria)) return false
      } else if (categoria === 'jogos') {
        if (p.tipo_anuncio_raiz !== 'jogos') return false
      } else if (categoria !== 'all' && p.categoria !== categoria) {
        return false
      }

      if (Number(p.preco) > priceMax) return false
      return true
    })

    switch (sort) {
      case 'price-asc': list = [...list].sort((a, b) => a.preco - b.preco); break
      case 'price-desc': list = [...list].sort((a, b) => b.preco - a.preco); break
      case 'newest': list = [...list].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)); break
      default: break
    }
    return list
  }, [busca, categoria, sort, priceMax, products])

  function limparFiltros() {
    setBusca('')
    setCategoria('all')
    setSort('relevance')
    setPriceMax(maxPrecoReal || 10000)
    setAvalMin(0)
    setSearchParams({})
  }

  const temFiltroAtivo = busca || categoria !== 'all' || sort !== 'relevance'

  return (
    <div className="container page-section" style={{ paddingTop: 32 }}>
      <h1 className="explore-title">Explorar Produtos</h1>
      <p className="text-secondary" style={{ marginBottom: 24 }}>
        Encontre os melhores itens, contas e serviços para os seus jogos favoritos
      </p>

      {/* Painel de filtros */}
      <div className="explore-filter-panel">

        {/* Linha 1: Busca + Categoria + Ordenar + Limpar */}
        <div className="explore-filter-row">
          <div className="explore-filter-group" style={{ flex: 2 }}>
            <label className="explore-filter-label">Pesquisar</label>
            <div className="explore-search-input">
              <Search size={15} />
              <input
                type="text"
                placeholder="Buscar produtos..."
                value={busca}
                onChange={e => setBusca(e.target.value)}
              />
              {busca && <button onClick={() => setBusca('')}><X size={14} /></button>}
            </div>
          </div>

          <div className="explore-filter-group">
            <label className="explore-filter-label">Categoria</label>
            <div className="explore-select-wrap">
              <select className="explore-select" value={categoria} onChange={e => setCategoria(e.target.value)}>
                {CATEGORIAS.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
              <ChevronDown size={14} className="explore-select-icon" />
            </div>
          </div>

          <div className="explore-filter-group">
            <label className="explore-filter-label">Ordenar por</label>
            <div className="explore-select-wrap">
              <select className="explore-select" value={sort} onChange={e => setSort(e.target.value)}>
                {SORT_OPTIONS.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
              </select>
              <ChevronDown size={14} className="explore-select-icon" />
            </div>
          </div>

          <div className="explore-filter-group explore-filter-limpar">
            <label className="explore-filter-label" style={{ visibility: 'hidden' }}>.</label>
            <button className="btn btn-secondary" onClick={limparFiltros}>
              <Trash2 size={14} /> Limpar filtros
            </button>
          </div>
        </div>

        {/* Linha 2: Faixa de preço + Avaliação */}
        <div className="explore-filter-row" style={{ marginTop: 14 }}>
          <div className="explore-filter-group" style={{ flex: 2 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <label className="explore-filter-label">Faixa de Preço (R$)</label>
              <span className="explore-filter-label">R$ 0,00 – R$ {priceMax.toLocaleString('pt-BR')},00</span>
            </div>
            <input
              type="range"
              className="explore-range"
              min={0}
              max={maxPrecoReal || 10000}
              value={priceMax}
              onChange={e => setPriceMax(Number(e.target.value))}
            />
          </div>

          <div className="explore-filter-group" style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <label className="explore-filter-label">Avaliação Mínima do Vendedor</label>
              <span className="explore-filter-label">{avalMin > 0 ? `${avalMin}★` : 'Sem filtro'}</span>
            </div>
            <input
              type="range"
              className="explore-range"
              min={0}
              max={5}
              step={0.5}
              value={avalMin}
              onChange={e => setAvalMin(Number(e.target.value))}
            />
          </div>
        </div>

        {/* Filtros ativos */}
        {temFiltroAtivo && (
          <div className="explore-filtros-ativos">
            <span className="text-tertiary" style={{ fontSize: 13 }}>Filtros ativos:</span>
            {busca && (
              <span className="explore-chip">
                Busca: {busca}
                <button onClick={() => setBusca('')}><X size={11} /></button>
              </span>
            )}
            {categoria !== 'all' && (
              <span className="explore-chip">
                {CATEGORIAS.find(c => c.id === categoria)?.label || categoria}
                <button onClick={() => setCategoria('all')}><X size={11} /></button>
              </span>
            )}
            {sort !== 'relevance' && (
              <span className="explore-chip">
                {SORT_OPTIONS.find(o => o.id === sort)?.label}
                <button onClick={() => setSort('relevance')}><X size={11} /></button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Resultados */}
      {loading ? (
        <p className="text-secondary" style={{ marginTop: 32 }}>Carregando produtos...</p>
      ) : filtered.length > 0 ? (
        <div className="product-grid explore-grid-wide">
          {filtered.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      ) : products.length === 0 ? (
        <div className="empty-state" style={{ marginTop: 40 }}>
          <h3>Ainda não há produtos cadastrados</h3>
          <Link to="/anunciar" className="btn btn-primary">Anunciar produto</Link>
        </div>
      ) : (
        <div className="empty-state" style={{ marginTop: 40 }}>
          <h3>Nenhum produto encontrado</h3>
          <p>Ajuste os filtros ou tente uma busca diferente.</p>
          <button className="btn btn-secondary" onClick={limparFiltros}>Limpar filtros</button>
        </div>
      )}
    </div>
  )
}
