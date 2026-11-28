import type { HTMLAttributes } from 'react';

type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';

/** Initials-only circular avatar — Sorgo never stores user photos. */
export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
  /** Full name; first two words become the initials. */
  name: string;
  /** sm 24, md 32, lg 40, xl 56 px (cabecera de perfil). */
  size?: AvatarSize;
  tone?: 'brand' | 'accent' | 'neutral';
}

const S: Record<AvatarSize, number> = { sm:24, md:32, lg:40, xl:56 };

export function Avatar({ name='', size='md', tone='brand', style, ...rest }: AvatarProps) {
  const px = S[size] || S.md;
  const initials = name.trim().split(/\s+/).slice(0,2).map((w) => w[0]||'').join('').toUpperCase();
  const t = tone === 'accent'
    ? { bg:'var(--senal-100)', fg:'var(--senal-700)' }
    : tone === 'neutral' ? { bg:'var(--asfalto-200)', fg:'var(--asfalto-700)' }
    : { bg:'var(--ruta-100)', fg:'var(--ruta-700)' };
  return (
    <span title={name} {...rest} style={{
      display:'inline-flex', alignItems:'center', justifyContent:'center',
      width:px, height:px, borderRadius:'var(--radius-pill)',
      background:t.bg, color:t.fg, fontFamily:'var(--font-body)',
      fontSize: px <= 24 ? 'var(--text-2xs)' : px >= 56 ? 'var(--text-md)' : 'var(--text-xs)', fontWeight:'var(--weight-bold)',
      letterSpacing:'0.02em', flex:'0 0 auto', ...style,
    }}>{initials}</span>
  );
}
