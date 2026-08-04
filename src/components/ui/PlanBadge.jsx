import { Star, Gem, ShieldCheck } from 'lucide-react'

const PLAN_META = {
  prata: { label: 'Prata', icon: ShieldCheck, className: 'plan-badge-prata' },
  ouro: { label: 'Ouro', icon: Star, className: 'plan-badge-ouro' },
  diamante: { label: 'Diamante', icon: Gem, className: 'plan-badge-diamante' },
}

/**
 * Badge visual do plano de visibilidade do anúncio (Prata/Ouro/Diamante).
 * Por padrão, não mostra nada para o plano "prata" (é o padrão, sem
 * necessidade de destaque) — passe showPrata para forçar exibição.
 */
export default function PlanBadge({ plano, showPrata = false, size = 12 }) {
  if (!plano || (plano === 'prata' && !showPrata)) return null
  const meta = PLAN_META[plano]
  if (!meta) return null
  const Icon = meta.icon
  return (
    <span className={`plan-badge ${meta.className}`}>
      <Icon size={size} style={{ marginRight: 4, verticalAlign: -2 }} />
      {meta.label}
    </span>
  )
}
