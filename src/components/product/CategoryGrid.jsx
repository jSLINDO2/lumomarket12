import { Link } from 'react-router-dom'
import { Gamepad2, Users, ArrowRight } from 'lucide-react'
import { useProducts } from '../../hooks/useProducts.js'
import { PLATAFORMAS_REDES_SOCIAIS } from '../../data/categoryTree.js'

// Destaque das duas categorias-mãe na Home. Categorias mais específicas
// (jogo, plataforma, subcategoria) ficam disponíveis nos filtros e no
// dropdown "Categorias" do Header — aqui mostramos só o resumo.
const HIGHLIGHT_CATEGORIES = [
  { id: 'jogos', name: 'Jogos', icon: Gamepad2, matchRoot: 'jogos' },
  { id: 'redes_sociais', name: 'Redes Sociais', icon: Users, matchCategoria: PLATAFORMAS_REDES_SOCIAIS.map((p) => p.id) },
]

export default function CategoryGrid() {
  const { products } = useProducts()

  return (
    <div className="category-grid">
      {HIGHLIGHT_CATEGORIES.map((cat) => {
        const Icon = cat.icon
        const count = products.filter((p) =>
          cat.matchRoot ? p.tipo_anuncio_raiz === cat.matchRoot : cat.matchCategoria.includes(p.categoria)
        ).length
        return (
          <Link key={cat.id} to={`/explorar?categoria=${cat.id}`} className="category-card">
            <div className="category-card-icon">
              <Icon size={22} strokeWidth={1.8} />
            </div>
            <div className="category-card-text">
              <h4>{cat.name}</h4>
              <p>{count} anúncio{count !== 1 ? 's' : ''} ativo{count !== 1 ? 's' : ''}</p>
            </div>
            <ArrowRight size={16} className="category-card-arrow" />
          </Link>
        )
      })}
    </div>
  )
}
