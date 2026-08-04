import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { tiktokAttributes } from '../../data/mockData.js'
import { GAMES, SUBCATEGORIAS, PLATAFORMAS_REDES_SOCIAIS } from '../../data/categoryTree.js'

const COUNTRIES = ['Brasil', 'EUA', 'Reino Unido', 'Alemanha']
const FOLLOWER_RANGES = [
  { id: 'any', label: 'Qualquer quantidade' },
  { id: '0-1k', label: '0 — 1 mil' },
  { id: '1k-10k', label: '1 mil — 10 mil' },
  { id: '10k-50k', label: '10 mil — 50 mil' },
  { id: '50k+', label: '50 mil +' },
]

export default function FilterSidebar({ filters, onChange }) {
  function toggle(key) {
    onChange({ ...filters, [key]: !filters[key] })
  }

  function setField(key, value) {
    onChange({ ...filters, [key]: value })
  }

  const isTikTok = filters.category === 'tiktok'

  return (
    <aside className="filter-sidebar">
      <div className="filter-sidebar-header">
        <h3>Filtros</h3>
        <button
          className="filter-clear"
          onClick={() =>
            onChange({
              category: 'all',
              country: 'all',
              followers: 'any',
              priceMin: '',
              priceMax: '',
              tiktokShop: false,
              liveEstudio: false,
              monetized: false,
              autoDelivery: false,
              verifiedSeller: false,
            })
          }
        >
          Limpar
        </button>
      </div>

      <FilterGroup title="Categoria">
        <label className="filter-radio">
          <input
            type="radio"
            name="category"
            checked={filters.category === 'all'}
            onChange={() => setField('category', 'all')}
          />
          Todas as categorias
        </label>

        <div className="filter-subgroup-label">Redes Sociais</div>
        <label className="filter-radio filter-radio-sub">
          <input
            type="radio"
            name="category"
            checked={filters.category === 'redes_sociais'}
            onChange={() => setField('category', 'redes_sociais')}
          />
          Redes Sociais (todas)
        </label>
        {PLATAFORMAS_REDES_SOCIAIS.map((p) => (
          <label className="filter-radio filter-radio-sub2" key={p.id}>
            <input
              type="radio"
              name="category"
              checked={filters.category === p.id}
              onChange={() => setField('category', p.id)}
            />
            {p.name}
          </label>
        ))}

        <div className="filter-subgroup-label">Jogos</div>
        {GAMES.map((g) => (
          <label className="filter-radio filter-radio-sub" key={g.id}>
            <input
              type="radio"
              name="category"
              checked={filters.category === g.id}
              onChange={() => setField('category', g.id)}
            />
            {g.name}
          </label>
        ))}

        <div className="filter-subgroup-label">Outros</div>
        {SUBCATEGORIAS.filter((sub) => sub.id !== 'redes_sociais').map((sub) => (
          <label className="filter-radio filter-radio-sub" key={sub.id}>
            <input
              type="radio"
              name="category"
              checked={filters.category === sub.id}
              onChange={() => setField('category', sub.id)}
            />
            {sub.name}
          </label>
        ))}
      </FilterGroup>

      {/* Atributos de TikTok só aparecem quando a categoria TikTok está selecionada,
          ou sempre visíveis para quem quiser cruzar com outras categorias — aqui optamos
          por deixá-los sempre visíveis dentro de "Recursos", já que um produto de qualquer
          categoria pode também ser do TikTok. */}

      <FilterGroup title="Faixa de preço">
        <div className="filter-price-row">
          <input
            className="input"
            type="number"
            placeholder="Mín."
            value={filters.priceMin}
            onChange={(e) => setField('priceMin', e.target.value)}
          />
          <span className="text-tertiary">—</span>
          <input
            className="input"
            type="number"
            placeholder="Máx."
            value={filters.priceMax}
            onChange={(e) => setField('priceMax', e.target.value)}
          />
        </div>
      </FilterGroup>

      <FilterGroup title="Seguidores">
        <select
          className="select"
          value={filters.followers}
          onChange={(e) => setField('followers', e.target.value)}
        >
          {FOLLOWER_RANGES.map((r) => (
            <option key={r.id} value={r.id}>{r.label}</option>
          ))}
        </select>
      </FilterGroup>

      <FilterGroup title="Recursos do TikTok">
        {tiktokAttributes.map((attr) => (
          <label className="filter-checkbox" key={attr.id}>
            <input type="checkbox" checked={!!filters[attr.id]} onChange={() => toggle(attr.id)} />
            {attr.label}
          </label>
        ))}
      </FilterGroup>

      <FilterGroup title="Outros recursos">
        <label className="filter-checkbox">
          <input type="checkbox" checked={filters.autoDelivery} onChange={() => toggle('autoDelivery')} />
          Entrega automática
        </label>
        <label className="filter-checkbox">
          <input type="checkbox" checked={filters.verifiedSeller} onChange={() => toggle('verifiedSeller')} />
          Vendedor verificado
        </label>
      </FilterGroup>
    </aside>
  )
}

function FilterGroup({ title, children }) {
  const [open, setOpen] = useState(true)
  return (
    <div className="filter-group">
      <button className="filter-group-header" type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span>{title}</span>
        <ChevronDown size={15} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
      </button>
      {open && <div className="filter-group-body">{children}</div>}
    </div>
  )
}

export { FOLLOWER_RANGES }
