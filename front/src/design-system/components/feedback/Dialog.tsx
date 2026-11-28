import React from 'react';
import {
  Dialog as DialogRoot, DialogBackdrop, DialogContent, DialogDescription, DialogTitle,
} from '@ui-sdk/react/dialog';
import { IconButton } from '../core/IconButton';
import './Dialog.css';

/**
 * Modal for a single focused task (nuevo viaje, confirmar borrado), built on ui-sdk's dialog:
 * focus trap, Escape, scroll lock and focus return. Centred on desktop; a bottom sheet under 640 px
 * with the footer buttons stacked full width. Without `onClose` it can't be dismissed.
 */
export interface DialogProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  open?: boolean;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Right-aligned action row; primary Button last (on a phone it stacks with the primary on top). */
  footer?: React.ReactNode;
  /** Max width on desktop, in px. Ignored under 640 px, where the sheet takes the full width. */
  width?: number;
  onClose?: () => void;
  children?: React.ReactNode;
}

// Quien lo desmonta en vez de pasar open={false} (ConfirmProvider) le saca a
// ui-sdk la chance de devolver el foco: se devuelve acá a lo que estaba
// enfocado al abrir. Sólo si el foco quedó suelto en <body>, para no pisar a
// ui-sdk ni al doble montaje de StrictMode.
function useReturnFocusOnUnmount(open: boolean) {
  // Sólo el caso de montarlo ya abierto: si se monta cerrado, ui-sdk abre y cierra con el componente vivo y devuelve el foco él.
  const [opener] = React.useState<HTMLElement | null>(() => (open && typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null));
  React.useEffect(() => () => {
    const focusIsLoose = !document.activeElement || document.activeElement === document.body;
    if (opener && opener.isConnected && focusIsLoose) opener.focus();
  }, [opener]);
}

// ui-sdk pone el foco adentro, lo atrapa, cierra con Escape, bloquea el scroll
// y devuelve el foco al cerrar. Sin onClose no hay forma de cerrarlo, así que
// tampoco se acepta Escape ni el toque afuera.
export function Dialog({ open=true, title, description, footer, width=520, onClose, children, className, style, ...rest }: DialogProps) {
  useReturnFocusOnUnmount(open);
  return (
    <DialogRoot open={open} dismissible={Boolean(onClose)} onOpenChange={(next) => { if (!next && onClose) onClose(); }}>
      <DialogBackdrop className="ds-dialog-backdrop" />
      <DialogContent {...rest}
        className={'ds-dialog' + (className ? ' ' + className : '')}
        // El ancho viaja como variable para que la regla de teléfono pueda pisarlo; un width inline le ganaría.
        style={{ '--ds-dialog-width': typeof width === 'number' ? width + 'px' : width, ...style } as React.CSSProperties}>
        <header className="ds-dialog__header">
          <div className="ds-dialog__heading">
            <DialogTitle className="ds-dialog__title">{title}</DialogTitle>
            {description ? <DialogDescription className="ds-dialog__description">{description}</DialogDescription> : null}
          </div>
          {/* IconButton directo y no DialogClose: el render de la parte le pisa el data-slot y pierde sus estilos y su área de toque. */}
          {onClose ? <IconButton icon="x" label="Cerrar" size="md" onClick={onClose} /> : null}
        </header>
        <div className="ds-dialog__body">{children}</div>
        {footer ? <footer className="ds-dialog__footer">{footer}</footer> : null}
      </DialogContent>
    </DialogRoot>
  );
}
