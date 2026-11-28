type Fila = { etiqueta: string; cantidad: number };

// Cantidad por categoría en un solo tono: lo que se compara es el largo de
// cada barra, no un color por estado (ver la skill de dataviz: una paleta
// categórica con el verde de marca no pasa la validación de contraste).
export function BarrasPorCantidad({ filas, titulo }: { filas: Fila[]; titulo: string }) {
    const maximo = Math.max(1, ...filas.map((f) => f.cantidad));

    return (
        <ul aria-label={titulo} style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
            {filas.map(({ etiqueta, cantidad }) => (
                <li
                    key={etiqueta}
                    style={{ display: "grid", gridTemplateColumns: "minmax(0, 34%) minmax(0, 1fr) auto", alignItems: "center", gap: "var(--space-3)" }}
                >
                    <span style={{ fontWeight: "var(--weight-medium)", fontSize: "var(--text-sm)", overflowWrap: "anywhere" }}>{etiqueta}</span>
                    <span
                        aria-hidden
                        style={{
                            height: 10,
                            width: `${(cantidad / maximo) * 100}%`,
                            minWidth: cantidad > 0 ? 4 : 0,
                            background: "var(--ruta-500)",
                            borderRadius: "0 4px 4px 0"
                        }}
                    />
                    <span style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", fontWeight: "var(--weight-semibold)" }}>{cantidad}</span>
                </li>
            ))}
        </ul>
    );
}
