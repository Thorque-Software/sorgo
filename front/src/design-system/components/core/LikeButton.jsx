import React from 'react';
import { Icon } from './Icon.jsx';

const S = {
  sm: { h: 26, icon: 14, font: 'var(--text-2xs)' },
  md: { h: 30, icon: 16, font: 'var(--text-xs)' },
};

// Formato local (es-AR) en vez de importar el helper de la app: el sistema de
// diseño no puede depender del código del producto que lo consume.
const countFormat = new Intl.NumberFormat('es-AR');

/**
 * Alterna la reacción del usuario sobre un registro (un posteo). Es un solo
 * botón con dos estados excluyentes — ya reaccioné / no reaccioné —, así que no
 * hay forma de dar like dos veces: el mismo control lo quita.
 */
export function LikeButton({ liked = false, count: total = 0, onToggle, pending = false, disabled = false, size = 'md', style, ...rest }) {
  const s = S[size] || S.md;
  const [hover, setHover] = React.useState(false);
  const blocked = disabled || pending;
  const value = countFormat.format(total);
  const action = liked ? 'Quitar me gusta' : 'Dar me gusta';

  // Mientras la reacción viaja al servidor (`pending`) el botón queda
  // in-hoverable pero no `disabled`: deshabilitarlo de verdad le sacaría el
  // foco al usuario de teclado justo después de reaccionar.
  const background = liked
    ? (hover && !blocked ? 'var(--pino-100)' : 'var(--surface-selected)')
    : (hover && !blocked ? 'var(--surface-hover)' : 'transparent');

  return (
    <button
      type="button"
      aria-pressed={liked}
      aria-label={action + '. ' + value + ' en total.'}
      aria-busy={pending || undefined}
      disabled={disabled}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={(event) => {
        if (blocked) return;
        onToggle && onToggle(event);
      }}
      {...rest}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)',
        height: s.h, padding: '0 var(--space-3)',
        fontFamily: 'var(--font-body)', fontSize: s.font,
        color: liked ? 'var(--text-brand)' : 'var(--text-muted)',
        background,
        border: '1px solid ' + (liked ? 'var(--pino-100)' : 'transparent'),
        borderRadius: 'var(--radius-sm)',
        cursor: blocked ? (pending ? 'progress' : 'not-allowed') : 'pointer',
        opacity: disabled ? 0.65 : 1,
        transition: 'var(--transition-control)',
        ...style,
      }}
    >
      <Icon name="heart" size={s.icon} />
      <span style={{ fontWeight: liked ? 'var(--weight-semibold)' : 'var(--weight-medium)' }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>{value}</span>{' '}
        me gusta
      </span>
    </button>
  );
}
