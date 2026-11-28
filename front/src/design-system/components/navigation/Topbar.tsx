import React from 'react';
import { Icon } from '../core/Icon';
import { IconButton } from '../core/IconButton';
import './Topbar.css';

/**
 * Screen header: optional back button, title (and parent path) on the left, search and actions on
 * the right. Sticky at the top, 60 px plus the top safe-area inset, white, hairline bottom. The title
 * truncates before the actions shrink, so it fits 360 px wide.
 */
export interface TopbarProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  title?: React.ReactNode;
  /** Uppercase parent path, e.g. "Catálogo". Avoid it above a short title: it reads as an eyebrow. */
  breadcrumb?: React.ReactNode;
  /** true for a default field, or a string used as the placeholder and accessible name. */
  search?: boolean | string;
  onSearch?: (value: string) => void;
  /** Controls shown at the right, before `user`. Keep them compact: they never wrap. */
  actions?: React.ReactNode;
  /** Usually the account menu or an Avatar. */
  user?: React.ReactNode;
  /** Shows a back chevron before the title; the main back affordance on phones. */
  onBack?: () => void;
  /** Accessible name of the back button. Default "Volver". */
  backLabel?: string;
}

export function Topbar({ title, breadcrumb, search, onSearch, actions, user, onBack, backLabel = 'Volver', ...rest }: TopbarProps) {
  return (
    <header {...rest} data-slot="topbar">
      {onBack ? <span data-slot="topbar-back"><IconButton icon="chevron-left" label={backLabel} size="lg" onClick={onBack} /></span> : null}
      <div data-slot="topbar-heading">
        {breadcrumb ? <div data-slot="topbar-crumb">{breadcrumb}</div> : null}
        {title ? <h2 data-slot="topbar-title">{title}</h2> : null}
      </div>
      {search ? (
        <label data-slot="topbar-search">
          <Icon name="search" size={16} color="var(--text-subtle)" />
          <input type="search" placeholder={typeof search === 'string' ? search : 'Buscar'}
            aria-label={typeof search === 'string' ? search : 'Buscar'}
            onChange={(e: React.ChangeEvent<HTMLInputElement>)=>onSearch&&onSearch(e.target.value)} />
        </label>
      ) : null}
      {actions || user ? <div data-slot="topbar-actions">{actions}{user}</div> : null}
    </header>
  );
}
