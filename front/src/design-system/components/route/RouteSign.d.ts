/** Cartel verde de ruta: el dato principal del viaje (llegada, turno) leído de un vistazo. */
export interface RouteSignProps extends React.HTMLAttributes<HTMLElement> {
  destination: React.ReactNode;
  /** Ej. "146 km". */
  distance?: React.ReactNode;
  /** El número grande: hora de llegada o de turno. */
  value?: React.ReactNode;
  valueLabel?: React.ReactNode;
  detail?: React.ReactNode;
  /** 'ruta' (verde, default) para el viaje; 'servicio' (azul) para el acopio o servicios. */
  tone?: 'ruta' | 'servicio';
}
export function RouteSign(props: RouteSignProps): JSX.Element;
