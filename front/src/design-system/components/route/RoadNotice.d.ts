/** Advertencia amarilla de ruta: un hecho que cambia el viaje y qué significa. */
export interface RoadNoticeProps extends React.HTMLAttributes<HTMLDivElement> {
  /** El hecho, corto: "15 km de tierra mojada: +32 min". */
  title: React.ReactNode;
  /** Contexto o qué hacer. */
  children?: React.ReactNode;
}
export function RoadNotice(props: RoadNoticeProps): JSX.Element;
