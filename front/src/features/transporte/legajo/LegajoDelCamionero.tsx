import { useCallback, useRef } from "react";
import type { ChangeEvent } from "react";
import { Alert, Badge, Button, Card, EmptyState, Icon, Skeleton, Table } from "../../../design-system";
import { aplicarDelLegajo, getLegajo, validarLegajo } from "../../../api/choferes";
import type { LegajoDelChofer } from "../../../api/choferes";
import { uploadDocuments } from "../../../api/documents";
import { useToast } from "../../../notifications/ToastProvider";
import { formatDate } from "../../../lib/format";
import { SemaforoLegajoBadge } from "./SemaforoLegajoBadge";
import { useLegajo } from "./useLegajo";

const NOMBRE_DOCUMENTO: Record<string, string> = {
    dni: "DNI",
    licencia: "Licencia",
    cedula_verde: "Cédula verde",
    seguro: "Seguro",
    vtv: "RTO/VTV",
    cpe: "Carta de porte",
    cupo: "Cupo"
};

const nombreDe = (tipo: string) => NOMBRE_DOCUMENTO[tipo] ?? tipo;

function SubirArchivos({ texto, variante, ocupado, onElegir }: { texto: string; variante: "primary" | "secondary"; ocupado: boolean; onElegir: (archivos: File[]) => void }) {
    const input = useRef<HTMLInputElement>(null);
    const elegir = (evento: ChangeEvent<HTMLInputElement>) => {
        const archivos = Array.from(evento.target.files ?? []);
        evento.target.value = "";
        if (archivos.length > 0) onElegir(archivos);
    };
    return (
        <>
            <input ref={input} type="file" accept="image/*,application/pdf" multiple hidden onChange={elegir} />
            <Button variant={variante} iconStart="upload" loading={ocupado} onClick={() => input.current?.click()}>
                {texto}
            </Button>
        </>
    );
}

type FilaCruce = LegajoDelChofer["cruce"][number];

const enMono = (fila: FilaCruce) => (fila.campo === "dni" || fila.campo === "cuit" ? "var(--font-mono)" : undefined);

function Cruce({ dato, ocupado, onAplicar }: { dato: LegajoDelChofer; ocupado: boolean; onAplicar: (campo: FilaCruce["campo"]) => void }) {
    return (
        <Table
            dense
            rows={dato.cruce}
            rowKey={(fila: FilaCruce) => fila.campo}
            aria-label="Ficha contra lo leído"
            columns={[
                { header: "Dato", cell: (fila: FilaCruce) => <strong>{fila.etiqueta}</strong> },
                { header: "En la ficha", wrap: true, cell: (fila: FilaCruce) => <span style={{ fontFamily: enMono(fila) }}>{fila.ficha}</span> },
                {
                    header: "Leído",
                    wrap: true,
                    cell: (fila: FilaCruce) => (
                        <span style={{ fontFamily: enMono(fila), color: fila.leido ? undefined : "var(--text-muted)" }}>{fila.leido ?? "No figura"}</span>
                    )
                },
                {
                    header: "",
                    align: "right",
                    cell: (fila: FilaCruce) =>
                        fila.coincide === true ? (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 4, color: "var(--text-success)" }}>
                                <Icon name="check" size={16} /> Coincide
                            </span>
                        ) : fila.coincide === false ? (
                            <Button size="sm" variant="secondary" disabled={ocupado} onClick={() => onAplicar(fila.campo)}>
                                Usar lo leído
                            </Button>
                        ) : null
                }
            ]}
        />
    );
}

function Resultado({ dato, ocupado, acciones }: { dato: LegajoDelChofer; ocupado: boolean; acciones: ReturnType<typeof useLegajo> }) {
    const legajo = dato.legajo!;
    const noCruzado = legajo.semaforo === null;

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
            {legajo.puedeEmitirQr ? (
                <Alert tone="success" title="Habilitado para recibir turno">
                    El silo le da turno cuando sale con su viaje.
                </Alert>
            ) : (
                <Alert tone="warning" title="No recibe turno en el silo">
                    {noCruzado ? "Falta cruzar el legajo con la ficha." : "Con el legajo en regla, el silo le da turno."}
                </Alert>
            )}

            <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)" }}>
                {legajo.tipoDocumentos.map((tipo) => (
                    <Badge key={tipo} tone="brand" icon="file-check">
                        {nombreDe(tipo)}
                    </Badge>
                ))}
                {legajo.noDetectados.map((tipo) => (
                    <Badge key={tipo} tone="neutral" icon="file-x">
                        Falta {nombreDe(tipo)}
                    </Badge>
                ))}
            </div>

            <Cruce dato={dato} ocupado={ocupado} onAplicar={(campo) => acciones.aplicar([campo])} />

            {dato.licencia ? (
                <p style={{ fontSize: "var(--text-sm)" }}>
                    Licencia {dato.licencia.clase ?? ""} N.º <span style={{ fontFamily: "var(--font-mono)" }}>{dato.licencia.numero ?? "—"}</span>
                    {dato.licencia.vencimiento ? ` · vence ${formatDate(`${dato.licencia.vencimiento}T12:00:00`)}` : ""}
                    {dato.licencia.vencida ? (
                        <>
                            {" "}
                            <Badge tone="error" icon="triangle-alert">
                                Vencida
                            </Badge>
                        </>
                    ) : null}
                </p>
            ) : null}

            <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)" }}>
                <Button iconStart="shield-check" variant={noCruzado ? "primary" : "secondary"} loading={ocupado} onClick={acciones.validar}>
                    {noCruzado ? "Cruzar con la ficha" : "Volver a cruzar"}
                </Button>
                <SubirArchivos texto="Subir un legajo nuevo" variante="secondary" ocupado={ocupado} onElegir={acciones.subir} />
            </div>
        </div>
    );
}

// El legajo vive en la ficha del camionero: se sube acá, el OCR lo lee en el
// back, se cruza con los datos de la empresa y su semáforo decide si el
// turnero le da turno.
export function LegajoDelCamionero({ chofer }: { chofer: { id: number; nombre: string; apellido: string } }) {
    const { showToast } = useToast();
    const pedir = useCallback(() => getLegajo(chofer.id), [chofer.id]);
    const acciones = useLegajo({
        pedir,
        subir: (archivos) => uploadDocuments(archivos, `Legajo de ${chofer.nombre} ${chofer.apellido}`, "driver", chofer.id),
        validar: () => validarLegajo(chofer.id),
        aplicar: (campos) => aplicarDelLegajo(chofer.id, campos),
        notificar: showToast
    });
    const { estado, dato, leyendo, ocupado } = acciones;
    const semaforo = dato?.legajo ? dato.legajo.semaforoEfectivo : "sin_legajo";

    return (
        <Card title="Legajo" subtitle="DNI, licencia, seguro, RTO/VTV y carta de porte" actions={dato ? <SemaforoLegajoBadge semaforo={semaforo} /> : undefined}>
            {estado.tipo === "cargando" && !dato ? <Skeleton height={120} /> : null}
            {estado.tipo === "error" ? <Alert tone="error" title="No pudimos cargar el legajo">{estado.mensaje}</Alert> : null}

            {dato && !dato.legajo ? (
                <EmptyState
                    icon="upload"
                    title="Todavía no cargaste su legajo"
                    description="Subí fotos o PDF de sus documentos. La app los lee y los compara con la ficha."
                    action={<SubirArchivos texto="Subir documentos" variante="primary" ocupado={ocupado} onElegir={acciones.subir} />}
                />
            ) : null}

            {leyendo ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
                    <p style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
                        <Icon name="loader-circle" size={18} /> Leyendo {dato?.legajo?.fileCount} {dato?.legajo?.fileCount === 1 ? "archivo" : "archivos"}…
                    </p>
                    <Skeleton height={80} />
                </div>
            ) : null}

            {dato?.legajo?.status === "failed" ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
                    <Alert tone="error" title="No pudimos leer los documentos">
                        {dato.legajo.error ?? "Probá con fotos más nítidas o un PDF."}
                    </Alert>
                    <SubirArchivos texto="Subir de nuevo" variante="primary" ocupado={ocupado} onElegir={acciones.subir} />
                </div>
            ) : null}

            {dato?.legajo?.status === "done" ? <Resultado dato={dato} ocupado={ocupado} acciones={acciones} /> : null}
        </Card>
    );
}
