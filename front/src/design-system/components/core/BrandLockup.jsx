import React from 'react';

// Lockup blanco: es el único activo de marca existente y está pensado para
// fondo oscuro (ver readme.md, "Faltantes de marca"). Por eso este
// componente se usa sobre --pino-900/--papel-900 y nunca sobre superficies
// claras, donde el wordmark blanco desaparece.
//
// La URL se resuelve con `import.meta.url` (no con un path relativo suelto)
// para que siga siendo válida en cualquier ruta de la app, igual que en Icon.
const lockupUrl = new URL('../../assets/logo-epublit-lockup-light.png', import.meta.url).href;

export function BrandLockup({ height = 22, alt = 'Epublit', style, ...rest }) {
  return (
    <img src={lockupUrl} alt={alt} {...rest}
      style={{ height, width: 'auto', display: 'block', ...style }} />
  );
}
