import { ShieldCheck } from 'lucide-react'
import Avatar from '../ui/Avatar.jsx'

export default function VerifiedSellers({ stores = [] }) {
  return (
    <div className="sellers-grid">
      {stores.map((store) => (
        <div className="seller-card" key={store.id}>
          <div className="seller-card-top">
            <span className="trust-pulse">
              <span className="seller-avatar">
                <Avatar src={store.avatar_url} alt={store.nome_loja} size="100%" />
              </span>
            </span>
            <span className="badge badge-verified">
              <ShieldCheck size={12} /> Verificado
            </span>
          </div>
          <h4>{store.nome_loja}</h4>
          <div className="seller-card-footer">
            <span className="text-tertiary" style={{ fontSize: 12 }}>
              Desde {new Date(store.created_at).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })}
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}
