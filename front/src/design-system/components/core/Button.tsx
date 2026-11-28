import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon } from './Icon';
import './controls.css';

/**
 * Primary action control. 6 px radius, Barlow Semi Condensed, solid route green for the single
 * main action per view; secondary (white + hairline) for everything beside it.
 * @startingPoint section="Core" subtitle="Buttons, icon buttons and states" viewport="700x180"
 */
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** primary = green, accent = signal yellow (one per screen, for what changes the trip), secondary, ghost, danger. */
  variant?: 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  /** Icon stem from assets/icons rendered before the label. */
  iconStart?: string;
  iconEnd?: string;
  fullWidth?: boolean;
  loading?: boolean;
  disabled?: boolean;
  children?: ReactNode;
}

const VARIANTS: readonly string[] = ['primary', 'accent', 'secondary', 'ghost', 'danger'];
const S: Record<NonNullable<ButtonProps['size']>, { h: string; px: number; fs: string; gap: number; ic: number }> = {
  sm:{ h:'var(--height-control-sm)', px:10, fs:'var(--text-xs)', gap:6, ic:14 },
  md:{ h:'var(--height-control)', px:14, fs:'var(--text-sm)', gap:8, ic:16 },
  lg:{ h:'var(--height-control-lg)', px:20, fs:'var(--text-base)', gap:9, ic:18 },
};

// Colores y estados (hover, press, disabled) en core/controls.css, keyed por data-variant.
export function Button({ variant='primary', size='md', iconStart, iconEnd, fullWidth, disabled, loading, children, style, ...rest }: ButtonProps) {
  const s = S[size] || S.md;
  return (
    <button type="button" disabled={disabled || loading}
      data-slot="ds-button" data-variant={VARIANTS.includes(variant) ? variant : 'primary'}
      data-loading={loading ? '' : undefined} aria-busy={loading || undefined}
      {...rest}
      style={{
        display:'inline-flex', alignItems:'center', justifyContent:'center', gap:s.gap,
        height:s.h, padding:'0 '+s.px+'px', width: fullWidth ? '100%' : undefined,
        fontFamily:'var(--font-body)', fontSize:s.fs, fontWeight:'var(--weight-semibold)',
        letterSpacing:'0.01em', lineHeight:1, whiteSpace:'nowrap',
        borderRadius:'var(--radius-sm)', ...style,
      }}>
      {loading ? <Icon name="loader-circle" size={s.ic} style={{animation:'sorgo-spin 900ms linear infinite'}} />
        : iconStart ? <Icon name={iconStart} size={s.ic} /> : null}
      {children}
      {iconEnd && !loading ? <Icon name={iconEnd} size={s.ic} /> : null}
    </button>
  );
}
