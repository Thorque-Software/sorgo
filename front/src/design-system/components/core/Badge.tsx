import type { HTMLAttributes, ReactNode } from 'react';
import { Icon } from './Icon';

/** Compact status label for rows and headers. Soft tinted fill, hairline border, 3 px radius. */
export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: 'neutral' | 'brand' | 'accent' | 'success' | 'warning' | 'error';
  /** Icon stem from assets/icons. */
  icon?: string;
  /** Show a small filled dot instead of an icon (document and trip states). */
  dot?: boolean;
  children?: ReactNode;
}

const T: Record<NonNullable<BadgeProps['tone']>, { bg: string; fg: string; bd: string }> = {
  neutral:{ bg:'var(--asfalto-100)', fg:'var(--asfalto-700)', bd:'var(--asfalto-200)' },
  brand:{ bg:'var(--ruta-50)', fg:'var(--ruta-700)', bd:'var(--ruta-100)' },
  accent:{ bg:'var(--senal-50)', fg:'var(--senal-700)', bd:'var(--senal-100)' },
  success:{ bg:'var(--exito-100)', fg:'var(--exito-600)', bd:'var(--exito-200)' },
  warning:{ bg:'var(--aviso-100)', fg:'var(--aviso-800)', bd:'var(--aviso-200)' },
  error:{ bg:'var(--error-100)', fg:'var(--error-600)', bd:'var(--error-200)' },
};

export function Badge({ tone='neutral', icon, dot, children, style, ...rest }: BadgeProps) {
  const t = T[tone] || T.neutral;
  return (
    <span {...rest} style={{
      display:'inline-flex', alignItems:'center', gap:6, minHeight:24, padding:'0 8px',
      fontFamily:'var(--font-body)', fontSize:'var(--text-xs)', fontWeight:'var(--weight-semibold)',
      letterSpacing:'0.02em', color:t.fg, background:t.bg,
      border:'1px solid '+t.bd, borderRadius:'var(--radius-xs)', whiteSpace:'nowrap', ...style,
    }}>
      {dot ? <span style={{width:6,height:6,borderRadius:'var(--radius-pill)',background:t.fg}} /> : null}
      {icon ? <Icon name={icon} size={12} /> : null}
      {children}
    </span>
  );
}
