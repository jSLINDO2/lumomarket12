import { Star, Quote } from 'lucide-react'
import { testimonials } from '../../data/mockData.js'

export default function Testimonials() {
  return (
    <div className="testimonials-grid">
      {testimonials.map((t) => (
        <div className="testimonial-card" key={t.id}>
          <Quote size={26} className="testimonial-quote-icon" />
          <div className="testimonial-rating">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} size={14} fill={i < t.rating ? '#FBBF3D' : 'none'} color={i < t.rating ? '#FBBF3D' : 'var(--border-strong)'} />
            ))}
          </div>
          <p className="testimonial-comment">{t.comment}</p>
          <div className="testimonial-author">
            <span className="seller-avatar seller-avatar-sm">{t.author.split(' ').map(n=>n[0]).slice(0,2).join('')}</span>
            <div>
              <div className="testimonial-author-name">{t.author}</div>
              <div className="testimonial-author-role">{t.role}</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
