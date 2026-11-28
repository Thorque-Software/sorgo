import type { HTMLAttributes } from "react";

/**
 * Bloque de papel que ocupa el lugar del contenido mientras carga. Es el
 * equivalente sin giro del spinner del botón: el sistema no usa spinners de página.
 */
export interface SkeletonProps extends HTMLAttributes<HTMLSpanElement> {
  width?: number | string;
  height?: number | string;
  /** Cualquier radio de la escala; default var(--radius-xs). */
  radius?: string;
  /** Fuerza un cuadrado perfecto (avatar, portada) en vez de una barra de texto. */
  circle?: boolean;
}

export function Skeleton({ width = "100%", height = 10, radius = "var(--radius-xs)", circle = false, style, ...rest }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      {...rest}
      style={{
        display: "block",
        width: circle ? height : width,
        height,
        borderRadius: circle ? "var(--radius-pill)" : radius,
        background: "var(--asfalto-100)",
        animation: "sorgo-pulse 1400ms ease-in-out infinite",
        ...style,
      }}
    />
  );
}
