import { useEffect } from "react";
import { Badge, Card, Skeleton, Table } from "../../../design-system";
import type { TableColumn } from "../../../design-system";
import { getStockSilo } from "../../../api/turnero";
import type { CamionEntrante, StockDelSilo as Stock } from "../../../api/turnero";
import { useRecurso } from "../../../lib/useRecurso";
import { formatKg, formatToneladas } from "../../../lib/format";
import { SiloVisual } from "./SiloVisual";

// El stock cambia cuando un camionero termina de descargar desde su celular:
// la portería lo ve sin recargar la página.
const REFRESCO_MS = 10_000;

// El silo de lo que entra no puede usar la escala del stock (un camión es
// el 0,3 % de 5.000 t y no se vería): se dibuja en escala de camiones, con
// al menos cuatro cargas típicas de alto.
const ESCALA_MINIMA_ENTRANTE_KG = 4 * 30_000;

const ESTADO: Record<CamionEntrante["estado"], { texto: string; tono: "neutral" | "brand" | "accent" }> = {
    pendiente: { texto: "Por salir a este silo", tono: "neutral" },
    en_camino: { texto: "En camino", tono: "brand" },
    llegado: { texto: "Descargando", tono: "accent" }
};

const COLUMNAS: TableColumn<CamionEntrante>[] = [
    { header: "Camión", cell: (c) => c.patente, mono: true },
    { header: "Camionero", cell: (c) => c.chofer, wrap: true },
    { header: "Carga", cell: (c) => (c.kg ? formatKg(c.kg) : "Sin dato"), align: "right" },
    { header: "Estado", cell: (c) => <Badge tone={ESTADO[c.estado].tono} dot>{ESTADO[c.estado].texto}</Badge> },
    { header: "Turno", cell: (c) => c.turno ?? "—", muted: true }
];

// Cada silo en su panel: los dos se leen como piezas hermanas, no como un gráfico suelto.
const PANEL = {
    margin: 0,
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    gap: "var(--space-3)",
    textAlign: "center" as const,
    padding: "var(--space-4)",
    border: "1px solid var(--border-subtle)",
    borderRadius: "var(--radius-md)",
    background: "var(--asfalto-50)"
};

const TITULO_PANEL = { margin: 0, alignSelf: "flex-start", font: "var(--weight-bold) var(--text-lg) var(--font-display)" };

function Leyenda() {
    const muestra = { width: 14, height: 14, borderRadius: 3, display: "inline-block" };
    return (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-4)", fontSize: "var(--text-sm)", color: "var(--text-muted)" }}>
            <span style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
                <span aria-hidden style={{ ...muestra, background: "var(--ruta-500)" }} /> Grano adentro
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
                <span
                    aria-hidden
                    style={{ ...muestra, background: "repeating-linear-gradient(45deg, var(--ruta-500) 0 2px, var(--ruta-50) 2px 5px)", border: "1px solid var(--ruta-500)" }}
                />
                Lo que viene en camino (simulado)
            </span>
        </div>
    );
}

function Silos({ stock }: { stock: Stock }) {
    const conCarga = stock.camiones.filter((c) => c.kg);
    const escala = Math.max(stock.entranteKg, ESCALA_MINIMA_ENTRANTE_KG);
    const proyectado = Math.min(stock.capacidadKg, stock.stockKg + stock.entranteKg);
    const porcentaje = (kg: number) => Math.round((kg / stock.capacidadKg) * 100);

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "var(--space-4)", alignItems: "start" }}>
                <figure style={PANEL}>
                    <h3 style={TITULO_PANEL}>Lo que va a entrar</h3>
                    <SiloVisual
                        titulo="Carga que va a entrar"
                        conEscala={false}
                        bloques={conCarga.map((c) => ({
                            clave: c.parada,
                            fraccion: (c.kg ?? 0) / escala,
                            titulo: `${c.patente} · ${c.chofer} · ${formatKg(c.kg ?? 0)}`,
                            etiqueta: `${c.patente} · ${formatToneladas(c.kg ?? 0)}`,
                            proyectado: true
                        }))}
                    />
                    <figcaption>
                        <strong style={{ display: "block", font: "var(--weight-bold) var(--text-2xl) var(--font-display)" }}>{formatKg(stock.entranteKg)}</strong>
                        <span style={{ fontSize: "var(--text-sm)", color: "var(--text-muted)" }}>
                            van a entrar con {conCarga.length} {conCarga.length === 1 ? "camión" : "camiones"} · un bloque por camión
                        </span>
                    </figcaption>
                </figure>

                <figure style={PANEL}>
                    <h3 style={TITULO_PANEL}>Stock actual</h3>
                    <SiloVisual
                        titulo="Stock actual"
                        nivel={stock.stockKg / stock.capacidadKg}
                        bloques={[
                            { clave: "stock", fraccion: stock.stockKg / stock.capacidadKg, titulo: `Stock: ${formatToneladas(stock.stockKg)}` },
                            {
                                clave: "entrante",
                                fraccion: (proyectado - stock.stockKg) / stock.capacidadKg,
                                titulo: `Suma lo que viene: ${formatKg(stock.entranteKg)}`,
                                proyectado: true
                            }
                        ]}
                    />
                    <figcaption>
                        <strong style={{ display: "block", font: "var(--weight-bold) var(--text-2xl) var(--font-display)" }}>
                            {formatToneladas(stock.stockKg)} <span style={{ fontSize: "var(--text-md)", color: "var(--text-muted)" }}>de {formatToneladas(stock.capacidadKg)}</span>
                        </strong>
                        <span style={{ fontSize: "var(--text-sm)", color: "var(--text-muted)" }}>
                            {porcentaje(stock.stockKg)} % lleno · con lo que viene, {formatToneladas(proyectado)} ({porcentaje(proyectado)} %)
                        </span>
                    </figcaption>
                </figure>
            </div>
            <Leyenda />
        </div>
    );
}

export function StockDelSilo() {
    const { estado, refrescar } = useRecurso(getStockSilo);

    useEffect(() => {
        const intervalo = window.setInterval(refrescar, REFRESCO_MS);
        return () => window.clearInterval(intervalo);
    }, [refrescar]);

    if (estado.tipo !== "listo") {
        return <Card title="Grano en el silo">{estado.tipo === "cargando" ? <Skeleton height={220} /> : <p>{estado.mensaje}</p>}</Card>;
    }

    return (
        <>
            <Card title={estado.dato.nombre} subtitle="Cuando un camión termina de descargar, su carga pasa al stock">
                <Silos stock={estado.dato} />
            </Card>
            <Card title="Camiones que traen grano" subtitle="Viajes en curso con parada en este silo" padded={false}>
                <Table columns={COLUMNAS} rows={estado.dato.camiones} rowKey={(c) => c.parada} empty="No hay camiones en camino a este silo." />
            </Card>
        </>
    );
}
