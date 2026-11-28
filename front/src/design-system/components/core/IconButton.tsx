import type { ButtonHTMLAttributes } from 'react';
import { Icon } from './Icon';
import './controls.css';

/** Square, label-less action for toolbars and table rows. Always pass `label` for a11y + tooltip. */
export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Icon stem from assets/icons. */
  icon: string;
  /** Accessible name, also used as the native title tooltip. */
  label: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'ghost' | 'outline' | 'solid';
  active?: boolean;
}

const S = { sm:{ b:26, ic:14 }, md:{ b:32, ic:16 }, lg:{ b:38, ic:18 } };

// Colores, hover y el área de toque de 44px en móvil: core/controls.css.
export function IconButton({ icon, label, size='md', variant='ghost', active, disabled, style, ...rest }: IconButtonProps) {
  const s = S[size] || S.md;
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled}
      data-slot="ds-icon-button" data-variant={variant} data-active={active ? '' : undefined} {...rest}
      style={{
        display:'inline-flex', alignItems:'center', justifyContent:'center', flex:'0 0 auto',
        width:s.b, height:s.b, padding:0, borderRadius:'var(--radius-sm)', ...style,
      }}>
      <Icon name={icon} size={s.ic} />
    </button>
  );
}
