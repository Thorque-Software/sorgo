/** Avance del viaje dibujado como mojones de ruta. */
export interface KmPostsProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Largo total del viaje en km. */
  total: number;
  /** Km donde se dibuja un mojón (incluí 0 y el total). */
  posts: number[];
  /** Km actual del camión. */
  current: number;
  currentLabel?: string;
}
export function KmPosts(props: KmPostsProps): JSX.Element;
