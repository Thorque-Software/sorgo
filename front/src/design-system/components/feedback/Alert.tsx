import type { HTMLAttributes, ReactNode } from 'react';
import { Icon } from '../core/Icon';
import { IconButton } from '../core/IconButton';

/** In-page message tied to the content around it. Tinted fill, hairline border, matching icon. */
export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  tone?: 'info' | 'success' | 'warning' | 'error';
  title?: ReactNode;
  children?: ReactNode;
  /** Renders a close affordance when provided. */
  onClose?: () => void;
}

const T: Record<NonNullable<AlertProps['tone']>, { bg: string; bd: string; fg: string; ic: string }> = {
  info:{ bg:'var(--servicio-50)', bd:'var(--servicio-200)', fg:'var(--servicio-800)', ic:'info' },
  success:{ bg:'var(--ruta-50)', bd:'var(--ruta-200)', fg:'var(--ruta-800)', ic:'circle-check' },
  warning:{ bg:'var(--aviso-100)', bd:'var(--aviso-200)', fg:'var(--aviso-800)', ic:'triangle-alert' },
  error:{ bg:'var(--error-100)', bd:'var(--error-200)', fg:'var(--error-800)', ic:'circle-alert' },
};

export function Alert({ tone='info', title, children, onClose, style, ...rest }: AlertProps) {
  const t = T[tone] || T.info;
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} {...rest} style={{
      display:'flex', alignItems:'flex-start', gap:'var(--space-3)',
      padding:'var(--space-3) var(--space-4)', background:t.bg,
      border:'1px solid '+t.bd, borderRadius:'var(--radius-md)', color:t.fg, ...style,
    }}>
      <Icon name={t.ic} size={17} style={{marginTop:1}} />
      <div style={{flex:1,minWidth:0}}>
        {title ? <div style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)'}}>{title}</div> : null}
        {children ? <div style={{fontSize:'var(--text-sm)',opacity:.9,marginTop:title?2:0,textWrap:'pretty'}}>{children}</div> : null}
      </div>
      {onClose ? (
        <IconButton icon="x" label="Cerrar" size="sm" onClick={onClose}
          style={{color:'inherit',margin:'-3px -6px -3px 0'}} />
      ) : null}
    </div>
  );
}
