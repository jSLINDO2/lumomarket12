export default function Logo({ size = 28 }) {
  const fs = size * 0.9

  return (
    <span style={{
      fontFamily: 'var(--font-display)',
      fontWeight: 900,
      fontSize: fs,
      letterSpacing: '0.01em',
      display: 'inline-flex',
      alignItems: 'center',
    }}>
      <span style={{
        color: '#ffffff',
        textShadow: '0 0 12px rgba(255,255,255,0.45), 0 0 24px rgba(255,255,255,0.2)',
      }}>
        Lumo
      </span>
      <span style={{ color: '#ffffff' }}>Market</span>
    </span>
  )
}
