/** Lockup blanco de Epublit, para superficies oscuras (ver readme.md, "Faltantes de marca"). */
export interface BrandLockupProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  /** Alto en píxeles; el ancho lo mantiene la proporción. Default 22 (barra lateral). */
  height?: number;
  /** Texto alternativo. Default "Epublit". */
  alt?: string;
}
export function BrandLockup(props: BrandLockupProps): JSX.Element;
