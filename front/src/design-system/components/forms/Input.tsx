import React from 'react';
import { Icon } from '../core/Icon';
import '../core/controls.css';

/**
 * Single-line text control. Inset hairline, 6 px radius, yellow focus ring.
 * @startingPoint section="Forms" subtitle="Inputs, selects, toggles" viewport="700x300"
 */
export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** Icon stem shown inside the field, left of the caret. */
  iconStart?: string;
  /** Static trailing unit in mono type, e.g. "ARS" or "%". */
  suffix?: React.ReactNode;
  invalid?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

// Borde, foco y estado inválido en core/controls.css (data-slot="ds-input").
export function Input({ iconStart, suffix, invalid, size='md', style, ...rest }: InputProps) {
  const h = size === 'sm' ? 'var(--height-control-sm)' : size === 'lg' ? 'var(--height-control-lg)' : 'var(--height-control)';
  return (
    <div data-slot="ds-input" data-invalid={invalid ? '' : undefined} data-disabled={rest.disabled ? '' : undefined}
      style={{
        display:'flex', alignItems:'center', gap:8, height:h, padding:'0 10px', minWidth:0,
        borderRadius:'var(--radius-sm)', ...style,
      }}>
      {iconStart ? <Icon name={iconStart} size={16} color="var(--text-subtle)" /> : null}
      <input aria-invalid={invalid || undefined} {...rest}
        style={{
          // margin -1px: el área tocable cubre también el borde del contenedor y llega a los 44px.
          flex:1, minWidth:0, alignSelf:'stretch', margin:'-1px 0', border:'none', outline:'none', boxShadow:'none', background:'transparent',
          fontFamily:'var(--font-body)', fontSize: size==='sm' ? 'var(--text-control-sm)' : 'var(--text-control)',
          color:'var(--text-body)',
        }} />
      {suffix ? <span style={{fontSize:'var(--text-xs)',color:'var(--text-subtle)',fontFamily:'var(--font-mono)'}}>{suffix}</span> : null}
    </div>
  );
}
