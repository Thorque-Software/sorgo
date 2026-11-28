// Panel de cartel de Vialidad: destino, distancia y llegada se leen como en la ruta.
const tones = {
  ruta: { bg: 'var(--ruta-700)', fg: 'var(--asfalto-0)' },
  servicio: { bg: 'var(--servicio-600)', fg: 'var(--asfalto-0)' },
};

export function RouteSign({ destination, distance, value, valueLabel, detail, tone = 'ruta', style, ...rest }) {
  const t = tones[tone] ?? tones.ruta;
  return (
    <section {...rest} style={{background:t.bg,color:t.fg,borderRadius:'var(--radius-lg)',padding:5,...style}}>
      <div style={{border:'2.5px solid currentColor',borderRadius:'calc(var(--radius-lg) - 3px)',padding:'var(--space-4) var(--space-4) var(--space-5)'}}>
        <p style={{display:'flex',justifyContent:'space-between',gap:'var(--space-3)',font:'var(--weight-bold) var(--text-xl)/var(--leading-tight) var(--font-display)'}}>
          <span>{destination}</span>{distance ? <span style={{whiteSpace:'nowrap'}}>{distance}</span> : null}
        </p>
        {value ? (
          <p style={{display:'flex',alignItems:'baseline',flexWrap:'wrap',gap:'var(--space-1) var(--space-3)',marginTop:'var(--space-3)'}}>
            <b style={{font:'var(--weight-black) var(--text-5xl)/0.9 var(--font-display)'}}>{value}</b>
            {valueLabel ? <span style={{font:'var(--weight-semibold) var(--text-lg) var(--font-display)'}}>{valueLabel}</span> : null}
          </p>
        ) : null}
        {detail ? <p style={{marginTop:'var(--space-2)',fontSize:'var(--text-md)'}}>{detail}</p> : null}
      </div>
    </section>
  );
}
