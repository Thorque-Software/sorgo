// Escudo de ruta + nombre: la marca habla el mismo idioma que la cartelería vial.
import type { HTMLAttributes } from 'react';

/** Marca de Sorgo: escudo de ruta + nombre. `inverse` para superficies verdes u oscuras. */
export interface BrandLockupProps extends HTMLAttributes<HTMLSpanElement> {
  /** Alto del escudo en px. Default 24. */
  height?: number;
  /** Texto blanco, para usar sobre --surface-brand. */
  inverse?: boolean;
}

export function BrandLockup({ height = 24, inverse = false, style, ...rest }: BrandLockupProps) {
  const fg = inverse ? 'var(--asfalto-0)' : 'var(--asfalto-900)';
  return (
    <span role="img" aria-label="Sorgo" {...rest} style={{display:'inline-flex',alignItems:'center',gap:Math.round(height*0.35),color:fg,...style}}>
      <svg width={Math.round(height*0.9)} height={height} viewBox="0 0 36 40" aria-hidden="true">
        <path d="M2 2h32v20c0 9-7.2 15.2-16 16C9.2 37.2 2 31 2 22z" fill="var(--ruta-700)" stroke={inverse ? 'var(--asfalto-0)' : 'var(--ruta-700)'} strokeWidth="3" strokeLinejoin="round"/>
        <path d="M18 30V13M18 19c-3-1-5-3-6-6M18 16c3-1 5-3 6-6" fill="none" stroke="var(--senal-400)" strokeWidth="3" strokeLinecap="round"/>
      </svg>
      <span style={{font:`var(--weight-black) ${Math.round(height*0.82)}px/1 var(--font-display)`,letterSpacing:'var(--tracking-wide)'}}>SORGO</span>
    </span>
  );
}
