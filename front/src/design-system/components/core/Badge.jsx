import React from 'react';
import { Icon } from './Icon.jsx';

const T = {
  neutral:{ bg:'var(--asfalto-100)', fg:'var(--asfalto-700)', bd:'var(--asfalto-200)' },
  brand:{ bg:'var(--ruta-50)', fg:'var(--ruta-700)', bd:'var(--ruta-100)' },
  accent:{ bg:'var(--senal-50)', fg:'var(--senal-700)', bd:'var(--senal-100)' },
  success:{ bg:'var(--exito-100)', fg:'var(--exito-600)', bd:'#C3DEDB' },
  warning:{ bg:'var(--aviso-100)', fg:'var(--aviso-600)', bd:'#EFDCB4' },
  error:{ bg:'var(--error-100)', fg:'var(--error-600)', bd:'#EDCBC7' },
};

export function Badge({ tone='neutral', icon, dot, children, style, ...rest }) {
  const t = T[tone] || T.neutral;
  return (
    <span {...rest} style={{
      display:'inline-flex', alignItems:'center', gap:6, height:22, padding:'0 8px',
      fontFamily:'var(--font-body)', fontSize:'var(--text-2xs)', fontWeight:'var(--weight-semibold)',
      letterSpacing:'0.02em', color:t.fg, background:t.bg,
      border:'1px solid '+t.bd, borderRadius:'var(--radius-xs)', whiteSpace:'nowrap', ...style,
    }}>
      {dot ? <span style={{width:6,height:6,borderRadius:'var(--radius-pill)',background:t.fg}} /> : null}
      {icon ? <Icon name={icon} size={12} /> : null}
      {children}
    </span>
  );
}
