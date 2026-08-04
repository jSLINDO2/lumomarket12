/**
 * Avatar de usuário/loja. Mostra a imagem real (avatar_url) quando existe;
 * caso contrário, mostra a inicial do nome em preto e branco até o usuário
 * trocar a foto.
 */
export default function Avatar({ src, alt = '', size = 40, className = '' }) {
  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        className={className}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          objectFit: 'cover',
          flexShrink: 0,
        }}
      />
    )
  }

  const initial = alt?.trim()?.charAt(0)?.toUpperCase() || '?'
  const isNumericSize = typeof size === 'number'

  return (
    <div
      className={className}
      role="img"
      aria-label={alt || 'Usuário sem foto de perfil'}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        flexShrink: 0,
        overflow: 'hidden',
        background: '#0a0a0a',
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 700,
        ...(isNumericSize ? { fontSize: Math.max(size * 0.42, 11) } : {}),
      }}
    >
      {initial}
    </div>
  )
}
