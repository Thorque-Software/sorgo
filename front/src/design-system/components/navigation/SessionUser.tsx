import React from 'react';
import { Avatar } from '../core/Avatar';
import { Icon } from '../core/Icon';
import './SessionUser.css';

/** Fila de sesión para el slot `footer` de `SidebarNav`: avatar, nombre y cerrar sesión. */
export interface SessionUserProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Nombre o usuario que se muestra junto al avatar. */
  name: string;
  /** Segunda línea opcional (email, rol). */
  caption?: React.ReactNode;
  onLogout: () => void;
  /** Nombre accesible del botón de salida. Default "Cerrar sesión". */
  logoutLabel?: string;
}

// Fila de sesión para el pie de `SidebarNav`: avatar, nombre y la acción de
// cerrar sesión. Vive en el sistema, y no en cada layout, porque hereda las
// convenciones de la barra oscura (hover blanco translúcido como el ítem
// activo, texto papel-50/300) que Button e IconButton no pueden reproducir
// sin romperles el estado de hover propio.
//
// El botón de salida no lleva etiqueta visible (la barra entra hasta 248 px),
// pero sí `aria-label` + `title`: sin eso queda un icono sin nombre accesible.
export function SessionUser({ name = '', caption, onLogout, logoutLabel = 'Cerrar sesión', ...rest }: SessionUserProps) {
  return (
    <div {...rest} data-slot="session-user">
      <Avatar name={name} size="md" />
      <span data-slot="session-user-text">
        <span data-slot="session-user-name">{name}</span>
        {caption ? <span data-slot="session-user-caption">{caption}</span> : null}
      </span>
      <button type="button" onClick={onLogout} aria-label={logoutLabel} title={logoutLabel} data-slot="session-user-logout">
        <Icon name="log-out" size={18} />
      </button>
    </div>
  );
}
