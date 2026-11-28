type Bloque = { clave: string | number; fraccion: number; titulo: string; proyectado?: boolean };

type SiloVisualProps = {
    titulo: string;
    // Fracciones del alto del silo (0 a 1), de abajo hacia arriba.
    bloques: Bloque[];
};

const ALTO = 150;
const ANCHO = 84;
const X = 18;
const Y = 42;
// Separación entre bloques, del color de la superficie (ver dataviz: 2px de aire entre rellenos).
const ESPACIO = 2;

// Un silo de chapa visto de frente: el grano sube desde abajo. Los bloques
// proyectados (lo que todavía no entró) van rayados, para que se vean
// distintos del grano que ya está adentro aunque no se distinga el color.
export function SiloVisual({ titulo, bloques }: SiloVisualProps) {
    // Un id por silo: con dos en la misma pantalla, el recorte de uno no puede pisar al otro.
    const recorte = `silo-${titulo.replace(/\W/g, "")}`;
    let base = Y + ALTO;
    const rectangulos = bloques.map((bloque) => {
        const alto = Math.max(bloque.fraccion > 0 ? 4 : 0, bloque.fraccion * ALTO);
        base -= alto;
        return { ...bloque, y: base, alto };
    });

    return (
        <svg viewBox="0 0 120 210" width="100%" style={{ maxWidth: 180 }} role="img" aria-label={titulo}>
            <defs>
                <clipPath id={recorte}>
                    <rect x={X} y={Y} width={ANCHO} height={ALTO} rx={6} />
                </clipPath>
                <pattern id="silo-rayado" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <rect width="6" height="6" fill="var(--ruta-50, #EAF4EE)" />
                    <line x1="0" y1="0" x2="0" y2="6" stroke="var(--ruta-500)" strokeWidth="2.5" />
                </pattern>
            </defs>

            <path d={`M${X - 6} ${Y + 2} L60 8 L${X + ANCHO + 6} ${Y + 2} Z`} fill="var(--asfalto-200)" stroke="var(--asfalto-500)" strokeWidth="1.5" strokeLinejoin="round" />
            <rect x={X} y={Y} width={ANCHO} height={ALTO} rx={6} fill="var(--asfalto-0)" stroke="var(--asfalto-500)" strokeWidth="1.5" />

            <g clipPath={`url(#${recorte})`}>
                {rectangulos.map(({ clave, y, alto, titulo: texto, proyectado }) => (
                    <rect
                        key={clave}
                        x={X}
                        y={y + ESPACIO / 2}
                        width={ANCHO}
                        height={Math.max(0, alto - ESPACIO)}
                        fill={proyectado ? "url(#silo-rayado)" : "var(--ruta-500)"}
                        style={{ transition: "y 0.8s ease, height 0.8s ease" }}
                    >
                        <title>{texto}</title>
                    </rect>
                ))}
            </g>

            <rect x={X} y={Y} width={ANCHO} height={ALTO} rx={6} fill="none" stroke="var(--asfalto-500)" strokeWidth="1.5" />
            <rect x={X - 4} y={Y + ALTO} width={ANCHO + 8} height={10} rx={2} fill="var(--asfalto-500)" />
        </svg>
    );
}
