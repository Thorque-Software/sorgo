import type { CSSProperties, HTMLAttributes } from 'react';

// Mapa nombre -> URL final del asset, resuelto por Vite en build time
// (hasheado) y en dev (servido tal cual). Un string relativo suelto
// ('../../assets/icons/' + name + '.svg') se resolvería contra la URL de
// la página, no del módulo, y rompería apenas la app tiene rutas.
const iconUrls = import.meta.glob('../../assets/icons/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

function resolveIconUrl(name: string) {
  const entry = Object.entries(iconUrls).find(([path]) => path.endsWith('/' + name + '.svg'));
  return entry ? entry[1] : undefined;
}

/** Lucide glyph tinted with currentColor. 20 px default UI size; 2 px Lucide stroke. */
export interface IconProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'color'> {
  /** File stem in assets/icons, e.g. "truck". */
  name: string;
  /** Pixel box. 16 dense tables, 18 controls, 20 nav, 24 empty states. */
  size?: number;
  /** Any CSS color; defaults to currentColor. */
  color?: string;
  style?: CSSProperties;
}

/** Renders a Lucide SVG from assets/icons as a currentColor-tintable mask. */
export function Icon({ name, size = 18, color = 'currentColor', style, ...rest }: IconProps) {
  const resolved = resolveIconUrl(name);
  const url = resolved ? 'url("' + resolved + '")' : undefined;
  return (
    <span
      aria-hidden="true"
      {...rest}
      style={{
        display: 'inline-block', width: size, height: size, flex: '0 0 auto',
        background: color, WebkitMaskImage: url, maskImage: url,
        WebkitMaskSize: 'contain', maskSize: 'contain',
        WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat',
        WebkitMaskPosition: 'center', maskPosition: 'center', ...style,
      }}
    />
  );
}
