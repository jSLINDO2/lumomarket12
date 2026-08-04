import { Zap, ShieldCheck, Sparkles, AlertCircle } from 'lucide-react'

const VARIANTS = {
  auto: { icon: Zap, className: 'badge-auto', label: 'Entrega automática' },
  verified: { icon: ShieldCheck, className: 'badge-verified', label: 'Vendedor verificado' },
  new: { icon: Sparkles, className: 'badge-warning', label: 'Novo' },
  lowstock: { icon: AlertCircle, className: 'badge-warning', label: 'Últimas unidades' },
}

export default function Badge({ type, label, className }) {
  const variant = VARIANTS[type]
  if (!variant) {
    return <span className={`badge badge-neutral ${className || ''}`}>{label}</span>
  }
  const Icon = variant.icon
  return (
    <span className={`badge ${variant.className} ${className || ''}`}>
      <Icon size={12} strokeWidth={2.3} />
      {label || variant.label}
    </span>
  )
}
