// Señal amarilla de advertencia: lo que cambia el viaje (tierra mojada, un papel por vencer).
export function RoadNotice({ title, children, style, ...rest }) {
  return (
    <div role="note" {...rest} style={{display:'flex',gap:'var(--space-4)',alignItems:'center',background:'var(--senal-400)',color:'var(--asfalto-900)',borderRadius:'var(--radius-lg)',padding:'var(--space-3) var(--space-4)',...style}}>
      <span aria-hidden="true" style={{flex:'none',width:26,height:26,margin:4,border:'3px solid currentColor',borderRadius:3,transform:'rotate(45deg)',display:'grid',placeItems:'center'}}>
        <b style={{transform:'rotate(-45deg)',font:'var(--weight-black) 15px/1 var(--font-display)'}}>!</b>
      </span>
      <div>
        <p style={{font:'var(--weight-bold) var(--text-md)/var(--leading-snug) var(--font-display)'}}>{title}</p>
        {children ? <p style={{fontSize:'var(--text-sm)',marginTop:2}}>{children}</p> : null}
      </div>
    </div>
  );
}
