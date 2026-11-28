/**
 * Primary action control. 6 px radius, Barlow Semi Condensed, solid route green for the single
 * main action per view; secondary (white + hairline) for everything beside it.
 * @startingPoint section="Core" subtitle="Buttons, icon buttons and states" viewport="700x180"
 */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** primary = green, accent = signal yellow (one per screen, for what changes the trip), secondary, ghost, danger. */
  variant?: 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  /** Icon stem from assets/icons rendered before the label. */
  iconStart?: string;
  iconEnd?: string;
  fullWidth?: boolean;
  loading?: boolean;
  disabled?: boolean;
  children?: React.ReactNode;
}
export function Button(props: ButtonProps): JSX.Element;
