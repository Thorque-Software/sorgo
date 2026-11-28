// Etiqueta chica en mayúsculas + valor, para las fichas de datos (un
// camionero, un pase validado). Mono para DNI, CUIT, CTG y patentes.
export function Dato({ etiqueta, valor, mono }: { etiqueta: string; valor: string; mono?: boolean }) {
    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
            <dt
                style={{
                    fontSize: "var(--text-xs)",
                    letterSpacing: "var(--tracking-caps)",
                    textTransform: "uppercase",
                    color: "var(--text-muted)"
                }}
            >
                {etiqueta}
            </dt>
            <dd
                style={{
                    margin: 0,
                    fontFamily: mono ? "var(--font-mono)" : undefined,
                    color: "var(--text-body)",
                    overflowWrap: "anywhere"
                }}
            >
                {valor}
            </dd>
        </div>
    );
}
