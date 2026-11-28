/**
 * Botón único que alterna la reacción del usuario sobre un registro: el mismo
 * control da y quita el "me gusta", con el total siempre visible al lado.
 * @startingPoint section="Core" subtitle="Like toggle with count" viewport="320x80"
 */
export interface LikeButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onToggle'> {
  /** Si el usuario de la sesión ya reaccionó. Define el estado visual y `aria-pressed`. */
  liked?: boolean;
  /** Total de "me gusta" del registro, ya con la reacción propia incluida. */
  count?: number;
  /** Alterna la reacción: dar si no estaba, quitar si estaba. */
  onToggle?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  /** La escritura está en curso: se ignoran los clicks repetidos y el botón queda en `aria-busy`. */
  pending?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md';
}
export function LikeButton(props: LikeButtonProps): JSX.Element;
