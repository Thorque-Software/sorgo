import React from 'react';
import { Icon } from '../core/Icon';
import './Toast.css';

/** Transient confirmation, bottom-left, dark green surface. One at a time; ~4 s. */
export interface ToastProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: 'success' | 'warning' | 'error';
  message: React.ReactNode;
  /** Single inline undo/see-it label. Rendered as a button only when `onAction` is given. */
  action?: React.ReactNode;
  /** Makes `action` a real button (keyboard, 44 px touch target on mobile). */
  onAction?: () => void;
  onClose?: () => void;
}

const TONE_ICON: Record<string, string> = { success:'circle-check', warning:'triangle-alert', error:'circle-alert' };

export function Toast({ tone='success', message, action, onAction, onClose, className, ...rest }: ToastProps) {
  return (
    <div role="status" data-slot="ds-toast" data-tone={tone} {...rest} className={className}>
      <Icon name={TONE_ICON[tone] || TONE_ICON.success} size={16} data-slot="ds-toast-icon" />
      <span data-slot="ds-toast-message">{message}</span>
      {action ? (
        onAction
          ? <button type="button" data-slot="ds-toast-action" onClick={onAction}>{action}</button>
          : <span data-slot="ds-toast-action">{action}</span>
      ) : null}
      {onClose ? (
        <button type="button" data-slot="ds-toast-close" onClick={onClose} aria-label="Cerrar">
          <Icon name="x" size={16} />
        </button>
      ) : null}
    </div>
  );
}
