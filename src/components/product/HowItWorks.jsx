import { Search, QrCode, PackageCheck, ShieldCheck } from 'lucide-react'
import { howItWorks } from '../../data/mockData.js'

const ICONS = { Search, QrCode, PackageCheck, ShieldCheck }

export default function HowItWorks() {
  return (
    <div className="how-it-works-grid">
      {howItWorks.map((step, i) => {
        const Icon = ICONS[step.icon]
        return (
          <div className="how-it-works-card" key={step.title}>
            <span className="how-it-works-step">{String(i + 1).padStart(2, '0')}</span>
            <div className="how-it-works-icon">
              <Icon size={20} strokeWidth={1.8} />
            </div>
            <h4>{step.title}</h4>
            <p>{step.description}</p>
          </div>
        )
      })}
    </div>
  )
}
