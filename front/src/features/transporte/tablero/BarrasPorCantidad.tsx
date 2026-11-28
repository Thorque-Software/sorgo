type Fila = { etiqueta: string; cantidad: number };

// Cantidad por categoría en un solo tono: lo que se compara es el largo de
// cada barra, no un color por estado (ver la skill de dataviz: una paleta
// categórica con el verde de marca no pasa la validación de contraste).
export function BarrasPorCantidad({ filas, titulo }: { filas: Fila[]; titulo: string }) {
    const maximo = Math.max(1, ...filas.map((f) => f.cantidad));

    return (
        <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: "0 var(--space-2)" }} aria-label={titulo}>
            <tbody>
                {filas.map(({ etiqueta, cantidad }) => (
                    <tr key={etiqueta} title={`${etiqueta}: ${cantidad}`}>
                        <th scope="row" style={{ textAlign: "left", fontWeight: "var(--weight-medium)", fontSize: "var(--text-sm)", width: "34%", paddingRight: "var(--space-3)" }}>
                            {etiqueta}
                        </th>
                        <td style={{ width: "100%" }}>
                            <div
                                aria-hidden
                                style={{
                                    height: 10,
                                    width: `${(cantidad / maximo) * 100}%`,
                                    minWidth: cantidad > 0 ? 4 : 0,
                                    background: "var(--ruta-500)",
                                    borderRadius: "0 4px 4px 0"
                                }}
                            />
                        </td>
                        <td style={{ paddingLeft: "var(--space-3)", textAlign: "right", fontVariantNumeric: "tabular-nums", fontWeight: "var(--weight-semibold)" }}>
                            {cantidad}
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
