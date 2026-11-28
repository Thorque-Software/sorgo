/** Marca de Sorgo: escudo de ruta + nombre. `inverse` para superficies verdes u oscuras. */
export interface BrandLockupProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Alto del escudo en px. Default 24. */
  height?: number;
  /** Texto blanco, para usar sobre --surface-brand. */
  inverse?: boolean;
}
export function BrandLockup(props: BrandLockupProps): JSX.Element;
