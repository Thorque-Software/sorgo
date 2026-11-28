export type BloqueDeSilo = {
    clave: string | number;
    // Fracción del alto del silo (0 a 1), apilada de abajo hacia arriba.
    fraccion: number;
    titulo: string;
    // Texto corto dentro del bloque, si entra ("AE123CD · 15 t").
    etiqueta?: string;
    proyectado?: boolean;
};

type SiloVisualProps = {
    titulo: string;
    bloques: BloqueDeSilo[];
    // Marca una línea de nivel con su porcentaje (el stock real).
    nivel?: number;
    // La escala de 0 a 100 % sólo tiene sentido si el alto es la capacidad del silo.
    conEscala?: boolean;
};

const X = 34;
const Y = 64;
const ANCHO = 104;
const ALTO = 168;
const NERVADURAS = 7;
// Aire entre bloques, del color de la chapa (dataviz: 2px entre rellenos).
const ESPACIO = 2;
const ALTO_MINIMO_ETIQUETA = 18;

function Estructura() {
    const nervaduras = Array.from({ length: NERVADURAS }, (_, i) => X + ((i + 1) * ANCHO) / (NERVADURAS + 1));
    return (
        <>
            {/* Techo cónico con remate y borde de chapa. */}
            <path d={`M${X - 8} ${Y} L${X + ANCHO / 2} ${Y - 46} L${X + ANCHO + 8} ${Y} Z`} fill="var(--asfalto-100)" stroke="var(--asfalto-500)" strokeWidth="1.5" strokeLinejoin="round" />
            <path d={`M${X + ANCHO / 2} ${Y - 46} L${X + ANCHO / 2 - 22} ${Y}`} stroke="var(--asfalto-300)" strokeWidth="1" />
            <path d={`M${X + ANCHO / 2} ${Y - 46} L${X + ANCHO / 2 + 22} ${Y}`} stroke="var(--asfalto-300)" strokeWidth="1" />
            <rect x={X + ANCHO / 2 - 7} y={Y - 54} width={14} height={9} rx={2} fill="var(--asfalto-300)" stroke="var(--asfalto-500)" strokeWidth="1.2" />
            <rect x={X - 8} y={Y - 2} width={ANCHO + 16} height={5} rx={2} fill="var(--asfalto-300)" />
            {/* Nervaduras de la chapa, por encima del grano para que se lea como un silo. */}
            {nervaduras.map((x) => (
                <line key={x} x1={x} y1={Y + 3} x2={x} y2={Y + ALTO} stroke="var(--asfalto-500)" strokeOpacity="0.18" strokeWidth="1" />
            ))}
            {[1, 2].map((i) => (
                <line key={i} x1={X} y1={Y + (ALTO * i) / 3} x2={X + ANCHO} y2={Y + (ALTO * i) / 3} stroke="var(--asfalto-500)" strokeOpacity="0.22" strokeWidth="1.5" />
            ))}
        </>
    );
}

function Escala() {
    return (
        <g>
            {[0, 25, 50, 75, 100].map((p) => {
                const y = Y + ALTO - (p / 100) * ALTO;
                return (
                    <g key={p}>
                        <line x1={X + ANCHO + 4} y1={y} x2={X + ANCHO + 9} y2={y} stroke="var(--asfalto-400)" strokeWidth="1" />
                        <text x={X + ANCHO + 12} y={y + 3.5} fontSize="10" fill="var(--text-muted)" style={{ fontVariantNumeric: "tabular-nums" }}>
                            {p}%
                        </text>
                    </g>
                );
            })}
        </g>
    );
}

// Un silo de chapa visto de frente: el grano sube desde abajo. Lo proyectado
// (lo que todavía no entró) va rayado, para distinguirse del grano real
// aunque no se vea el color.
export function SiloVisual({ titulo, bloques, nivel, conEscala = true }: SiloVisualProps) {
    // Un id por silo: con dos en la misma pantalla, el recorte de uno no puede pisar al otro.
    const id = titulo.replace(/\W/g, "");

    let base = Y + ALTO;
    const rectangulos = bloques.map((bloque) => {
        const alto = Math.min(ALTO, Math.max(bloque.fraccion > 0 ? 5 : 0, bloque.fraccion * ALTO));
        base -= alto;
        return { ...bloque, y: base, alto };
    });
    const yNivel = nivel === undefined ? null : Y + ALTO - Math.min(1, nivel) * ALTO;

    return (
        <svg viewBox="0 0 190 268" width="100%" style={{ maxWidth: 260 }} role="img" aria-label={titulo}>
            <defs>
                <clipPath id={`cuerpo-${id}`}>
                    <rect x={X} y={Y} width={ANCHO} height={ALTO} rx={4} />
                </clipPath>
                <pattern id={`rayado-${id}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <rect width="7" height="7" fill="var(--ruta-50)" />
                    <line x1="0" y1="0" x2="0" y2="7" stroke="var(--ruta-500)" strokeWidth="3" />
                </pattern>
            </defs>

            <rect x={X} y={Y} width={ANCHO} height={ALTO} rx={4} fill="var(--asfalto-0)" />

            <g clipPath={`url(#cuerpo-${id})`}>
                {rectangulos.map(({ clave, y, alto, titulo: texto, etiqueta, proyectado }) => (
                    <g key={clave}>
                        <rect
                            x={X}
                            y={y + ESPACIO / 2}
                            width={ANCHO}
                            height={Math.max(0, alto - ESPACIO)}
                            fill={proyectado ? `url(#rayado-${id})` : "var(--ruta-500)"}
                            style={{ transition: "y 0.8s ease, height 0.8s ease" }}
                        >
                            <title>{texto}</title>
                        </rect>
                        {etiqueta && alto >= ALTO_MINIMO_ETIQUETA ? (
                            <text
                                x={X + ANCHO / 2}
                                y={y + alto / 2 + 4}
                                textAnchor="middle"
                                fontSize="11"
                                fontWeight="600"
                                fill={proyectado ? "var(--ruta-800, var(--text-body))" : "var(--asfalto-0)"}
                                stroke={proyectado ? "var(--ruta-50)" : "none"}
                                strokeWidth={proyectado ? 3 : 0}
                                paintOrder="stroke"
                                style={{ fontVariantNumeric: "tabular-nums" }}
                            >
                                {etiqueta}
                            </text>
                        ) : null}
                    </g>
                ))}
            </g>

            <Estructura />
            <rect x={X} y={Y} width={ANCHO} height={ALTO} rx={4} fill="none" stroke="var(--asfalto-500)" strokeWidth="1.5" />

            {yNivel !== null ? (
                <g>
                    <line x1={X - 6} y1={yNivel} x2={X + ANCHO} y2={yNivel} stroke="var(--asfalto-900)" strokeWidth="1.5" strokeDasharray="4 3" />
                    <text x={X - 8} y={yNivel + 4} textAnchor="end" fontSize="11" fontWeight="700" fill="var(--text-body)">
                        {Math.round((nivel ?? 0) * 100)}%
                    </text>
                </g>
            ) : null}

            {conEscala ? <Escala /> : null}

            {/* Base de hormigón y patas. */}
            <rect x={X - 6} y={Y + ALTO} width={ANCHO + 12} height={8} rx={2} fill="var(--asfalto-500)" />
            <rect x={X - 14} y={Y + ALTO + 8} width={ANCHO + 28} height={6} rx={2} fill="var(--asfalto-300)" />
        </svg>
    );
}
