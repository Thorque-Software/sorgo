import type React from 'react';
// Panel de cartel de Vialidad: destino, distancia y llegada se leen como en la ruta.
const tones: Record<string, { bg: string; fg: string }> = {
  ruta: { bg: 'var(--ruta-700)', fg: 'var(--asfalto-0)' },
  servicio: { bg: 'var(--servicio-600)', fg: 'var(--asfalto-0)' },
};

/** Cartel verde de ruta: el dato principal del viaje (llegada, turno) leído de un vistazo. */
export interface RouteSignProps extends React.HTMLAttributes<HTMLElement> {
  destination: React.ReactNode;
  /** Ej. "146 km". */
  distance?: React.ReactNode;
  /** El número grande: hora de llegada o de turno. */
  value?: React.ReactNode;
  valueLabel?: React.ReactNode;
  detail?: React.ReactNode;
  /** 'ruta' (verde, default) para el viaje; 'servicio' (azul) para el acopio o servicios. */
  tone?: 'ruta' | 'servicio';
}

export function RouteSign({ destination, distance, value, valueLabel, detail, tone = 'ruta', style, ...rest }: RouteSignProps) {
  const t = tones[tone] ?? tones.ruta;
  return (
    <section {...rest} style={{background:t.bg,color:t.fg,borderRadius:'var(--radius-lg)',padding:5,...style}}>
      <div style={{border:'2.5px solid currentColor',borderRadius:'calc(var(--radius-lg) - 3px)',padding:'var(--space-4) var(--space-4) var(--space-5)'}}>
        <p style={{display:'flex',flexWrap:'wrap',justifyContent:'space-between',gap:'0 var(--space-3)',overflowWrap:'anywhere',font:'var(--weight-bold) var(--text-xl)/var(--leading-tight) var(--font-display)'}}>
          <span>{destination}</span>{distance ? <span style={{whiteSpace:'nowrap'}}>{distance}</span> : null}
        </p>
        {value ? (
          <p style={{display:'flex',alignItems:'baseline',flexWrap:'wrap',gap:'var(--space-1) var(--space-3)',marginTop:'var(--space-3)'}}>
            <b style={{font:'var(--weight-black) var(--text-5xl)/0.9 var(--font-display)',overflowWrap:'anywhere'}}>{value}</b>
            {valueLabel ? <span style={{font:'var(--weight-semibold) var(--text-lg) var(--font-display)'}}>{valueLabel}</span> : null}
          </p>
        ) : null}
        {detail ? <p style={{marginTop:'var(--space-2)',fontSize:'var(--text-md)'}}>{detail}</p> : null}
      </div>
    </section>
  );
}
