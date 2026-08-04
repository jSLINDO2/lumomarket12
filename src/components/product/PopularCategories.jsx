import { Link } from 'react-router-dom'
import { Camera, Music2, SquarePlay, MessageSquare, Tv, Video } from 'lucide-react'

// Cards grandes estilo "capa", cada categoria com uma cor sólida própria
// (sem usar logo ou arte de terceiros — só um ícone genérico representando
// o conceito da rede social).
const POPULAR = [
  { id: 'instagram', name: 'Instagram', icon: Camera, bg: '#7B3FA0' },
  { id: 'tiktok', name: 'TikTok', icon: Music2, bg: '#101010' },
  { id: 'youtube', name: 'YouTube', icon: SquarePlay, bg: '#A1241F' },
  { id: 'discord', name: 'Discord', icon: MessageSquare, bg: '#3D4480' },
  { id: 'twitch', name: 'Twitch', icon: Tv, bg: '#4B2E83' },
  { id: 'kwai', name: 'Kwai', icon: Video, bg: '#E0792B' },
]

export default function PopularCategories() {
  return (
    <div className="popular-categories">
      <span className="popular-categories-label">Categorias populares</span>
      <div className="popular-categories-grid">
        {POPULAR.map(({ id, name, icon: Icon, bg }) => (
          <Link key={id} to={`/explorar?categoria=${id}`} className="popular-cat-card">
            <div className="popular-cat-cover" style={{ background: bg }}>
              <Icon size={34} strokeWidth={1.5} color="#fff" />
            </div>
            <span className="popular-cat-name">{name}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}
