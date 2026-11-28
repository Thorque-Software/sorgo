import type React from 'react';
/** Avance del viaje dibujado como mojones de ruta. */
export interface KmPostsProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Largo total del viaje en km. */
  total: number;
  /** Km donde se dibuja un mojón (incluí 0 y el total). */
  posts: number[];
  /** Km actual del camión. */
  current: number;
  currentLabel?: string;
}

// Mojones de ruta como barra de avance: el camionero ya los lee así en el camino.
export function KmPosts({ total, posts, current, currentLabel = 'vos', style, ...rest }: KmPostsProps) {
  const at = (km: number) => `${Math.min(100, Math.max(0, (km / total) * 100))}%`;
  // El margen lateral es medio mojón (34px) más 1px de borde: los mojones de 0 y del total quedan dentro de la caja.
  const edge = 18;
  return (
    <div role="img" aria-label={`Kilómetro ${current} de ${total}`} {...rest} style={{position:'relative',height:64,margin:`0 ${edge}px`,...style}}>
      <span style={{position:'absolute',left:0,right:0,top:22,height:4,borderRadius:2,background:'var(--asfalto-900)'}} />
      <span style={{position:'absolute',left:0,top:22,height:4,borderRadius:2,width:at(current),background:'var(--ruta-700)'}} />
      {posts.map((km) => {
        const passed = km <= current;
        return (
          <span key={km} style={{position:'absolute',left:at(km),top:8,width:34,marginLeft:-17,textAlign:'center',padding:'4px 0',borderRadius:'4px 4px 0 0',border:`2px solid ${passed ? 'var(--ruta-700)' : 'var(--asfalto-900)'}`,background:passed ? 'var(--ruta-700)' : 'var(--asfalto-0)',color:passed ? 'var(--asfalto-0)' : 'var(--asfalto-900)',font:'var(--weight-bold) var(--text-xs) var(--font-display)'}}>{km}</span>
        );
      })}
      <span style={{position:'absolute',left:`clamp(${-edge}px, calc(${at(current)} - 28px), calc(100% - ${56 - edge}px))`,top:46,width:56,textAlign:'center',font:'var(--weight-semibold) var(--text-xs) var(--font-display)',color:'var(--text-muted)'}}>{currentLabel}</span>
    </div>
  );
}
