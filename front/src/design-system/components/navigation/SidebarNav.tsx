import React from 'react';
import { Icon } from '../core/Icon';
import { BrandLockup } from '../core/BrandLockup';
import './SidebarNav.css';

// Un click con modificador (o con la rueda) abre el link en otra pestaña:
// ahí manda el navegador y no se llama a onChange.
function opensElsewhere(event: React.MouseEvent) {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;
}

/**
 * Primary navigation. From 768 px up it is the fixed dark-green sidebar (248 px, sticky, full
 * height) with the white lockup in its header and uppercase section dividers. Below 768 px the same
 * nav becomes a bottom tab bar (`--height-tabbar` + safe-area inset): icon over label, active item
 * on a signal-yellow pill; header, sections and footer hide there, so keep it to 5 items or fewer.
 * The layout reserves that bottom space.
 * @startingPoint section="Navigation" subtitle="App sidebar and top bar" viewport="700x360"
 */
export interface SidebarNavItem {
  /** Renders as an uppercase group divider instead of a link. */
  section?: string;
  value?: string;
  label?: string;
  /** Icon stem from assets/icons. */
  icon?: string;
  /** Small mono counter on the right. */
  badge?: string | number;
  /**
   * Destination URL. With it the item is a real link (opens in a new tab with a modified click);
   * a plain click still calls `onChange` instead of a full page load. Without it, a button.
   */
  href?: string;
}
export interface SidebarNavProps extends Omit<React.HTMLAttributes<HTMLElement>, 'onChange'> {
  items: SidebarNavItem[];
  /** Value of the current item: it gets `aria-current="page"` and the active style. */
  value?: string;
  onChange?: (value: string) => void;
  /** Bottom block, usually `SessionUser`. Hidden in the bottom tab bar. */
  footer?: React.ReactNode;
}

export function SidebarNav({ items=[], value, onChange, footer, 'aria-label': ariaLabel = 'Navegación principal', ...rest }: SidebarNavProps) {
  const select = (event: React.MouseEvent, item: SidebarNavItem) => {
    if (!onChange || (item.href && opensElsewhere(event))) return;
    if (item.href) event.preventDefault();
    onChange(item.value ?? '');
  };

  return (
    <nav aria-label={ariaLabel} {...rest} data-slot="sidebar-nav">
      <div data-slot="sidebar-nav-header">
        <BrandLockup height={24} inverse />
      </div>
      <ul data-slot="sidebar-nav-list">
        {items.map(it => {
          if (it.section) return <li key={it.section} data-slot="sidebar-nav-section">{it.section}</li>;
          const on = it.value === value;
          const content = (
            <>
              <span data-slot="sidebar-nav-icon"><Icon name={it.icon ?? ''} size={20} /></span>
              <span data-slot="sidebar-nav-label">{it.label}</span>
              {it.badge ? <span data-slot="sidebar-nav-badge">{it.badge}</span> : null}
            </>
          );
          const itemProps = {
            'data-slot': 'sidebar-nav-item',
            'data-active': on ? '' : undefined,
            'aria-current': on ? ('page' as const) : undefined,
            onClick: (event: React.MouseEvent) => select(event, it),
          };
          return (
            <li key={it.value}>
              {it.href
                ? <a href={it.href} {...itemProps}>{content}</a>
                : <button type="button" {...itemProps}>{content}</button>}
            </li>
          );
        })}
      </ul>
      {footer ? <div data-slot="sidebar-nav-footer">{footer}</div> : null}
    </nav>
  );
}
