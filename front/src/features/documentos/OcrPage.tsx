import { useCallback, useEffect, useState } from "react";
import type { ChangeEvent } from "react";
import {
    Alert,
    Badge,
    Button,
    Card,
    EmptyState,
    Field,
    Input,
    Skeleton,
    Table,
    Topbar
} from "../../design-system";
import { ApiError } from "../../api/client";
import {
    getDocumentBatch,
    listDocuments,
    uploadDocuments,
    validateDocumentBatch
} from "../../api/documents";
import type {
    DocumentBatch,
    DocumentBatchDetail,
    DocumentValidationContext,
    DocumentoExtraido,
    Semaforo
} from "../../api/documents";
import "./OcrPage.css";

const SEMAFORO_LABEL: Record<Semaforo, string> = {
    verde: "Verde",
    amarillo: "Amarillo",
    rojo: "Rojo",
    en_revision: "En revisión"
};

function mensaje(error: unknown): string {
    if (error instanceof ApiError || error instanceof Error) return error.message;
    return "No pudimos completar la operación";
}

function fecha(valor: string | null): string {
    if (!valor) return "—";
    const date = new Date(valor);
    if (Number.isNaN(date.getTime())) return valor;
    return new Intl.DateTimeFormat("es-AR", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
    }).format(date);
}

function texto(datos: Record<string, unknown>, clave: string): string | undefined {
    const valor = datos[clave];
    if (typeof valor === "string" && valor.trim()) return valor;
    if (typeof valor === "number") return String(valor);
    return undefined;
}

function numero(datos: Record<string, unknown>, clave: string): number | undefined {
    const valor = texto(datos, clave);
    if (!valor) return undefined;
    const parsed = Number(valor.replace(/\./g, "").replace(",", "."));
    return Number.isFinite(parsed) ? parsed : undefined;
}

function documento(detail: DocumentBatchDetail, tipo: string): DocumentoExtraido | undefined {
    return detail.documentos.find((item) => item.tipo === tipo);
}

function contextoDeDetalle(detail: DocumentBatchDetail): DocumentValidationContext {
    const dni = documento(detail, "dni");
    const licencia = documento(detail, "licencia");
    const cpe = documento(detail, "cpe");
    const cupo = documento(detail, "cupo");
    const cede = documento(detail, "cedula_verde");
    const cpeDatos = cpe?.datos ?? {};
    const cedeDatos = cede?.datos ?? {};
    const cupoDatos = cupo?.datos ?? {};

    return {
        fechaViaje: detail.validation?.fechaReferencia ?? undefined,
        driver: {
            nombre: dni ? texto(dni.datos, "nombre") : undefined,
            apellido: dni ? texto(dni.datos, "apellido") : undefined,
            dni: dni ? texto(dni.datos, "numero_dni") : undefined,
            cuit: texto(cpeDatos, "cuit_chofer"),
            licenciaNumero: licencia ? texto(licencia.datos, "numero_licencia") : undefined,
            licenciaClase: licencia ? texto(licencia.datos, "clase") : undefined
        },
        vehicle: {
            dominio: texto(cpeDatos, "dominio_chasis") ?? texto(cedeDatos, "dominio"),
            dominioAcoplado: texto(cpeDatos, "dominio_acoplado"),
            chasis: texto(cedeDatos, "chasis"),
            requiereCedulaAcoplado: true
        },
        trip: {
            plantaCodigo: texto(cpeDatos, "planta_codigo") ?? texto(cupoDatos, "planta_codigo"),
            numeroTurno: texto(cpeDatos, "numero_turno") ?? texto(cupoDatos, "codigo"),
            campania: texto(cpeDatos, "campania"),
            especie: texto(cpeDatos, "grano_especie") ?? texto(cupoDatos, "producto"),
            pesoBrutoKg: numero(cpeDatos, "peso_bruto_kg"),
            pesoTaraKg: numero(cpeDatos, "peso_tara_kg"),
            pesoNetoKg: numero(cpeDatos, "peso_neto_kg")
        },
        carrier: {
            nombre: texto(cpeDatos, "empresa_transportista"),
            cuit: texto(cpeDatos, "cuit_transportista")
        }
    };
}

function tono(semaforo: Semaforo | null): "neutral" | "success" | "warning" | "error" {
    if (semaforo === "verde") return "success";
    if (semaforo === "amarillo") return "warning";
    if (semaforo === "rojo") return "error";
    return "neutral";
}

function tonoAlerta(semaforo: Semaforo | null): "info" | "success" | "warning" | "error" {
    if (semaforo === "verde") return "success";
    if (semaforo === "amarillo") return "warning";
    if (semaforo === "rojo") return "error";
    return "info";
}

function etiqueta(clave: string): string {
    return clave.replace(/_/g, " ").replace(/^./, (letra) => letra.toUpperCase());
}

function valor(contenido: unknown): string {
    if (contenido === null || contenido === undefined || contenido === "") return "—";
    if (Array.isArray(contenido)) return contenido.join(", ");
    if (typeof contenido === "object") return JSON.stringify(contenido);
    return String(contenido);
}

export function OcrPage() {
    const [batches, setBatches] = useState<DocumentBatch[]>([]);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [detail, setDetail] = useState<DocumentBatchDetail | null>(null);
    const [files, setFiles] = useState<File[]>([]);
    const [referencia, setReferencia] = useState("");
    const [cargandoLista, setCargandoLista] = useState(true);
    const [cargandoDetalle, setCargandoDetalle] = useState(false);
    const [subiendo, setSubiendo] = useState(false);
    const [validando, setValidando] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [aviso, setAviso] = useState<string | null>(null);

    const refrescarLista = useCallback(async () => {
        const respuesta = await listDocuments({ pageSize: 100 });
        setBatches(respuesta.items);
        setSelectedId((actual) => {
            if (actual && respuesta.items.some((item) => item.id === actual)) return actual;
            return respuesta.items.find((item) => item.id === "seed_legajo_juan")?.id
                ?? respuesta.items[0]?.id
                ?? null;
        });
    }, []);

    const cargarDetalle = useCallback(async (id: string) => {
        setCargandoDetalle(true);
        try {
            const respuesta = await getDocumentBatch(id);
            setDetail(respuesta.data);
            setError(null);
        } catch (fallo) {
            setError(mensaje(fallo));
            setDetail(null);
        } finally {
            setCargandoDetalle(false);
        }
    }, []);

    const esperarProcesamiento = useCallback(async (id: string) => {
        for (let intento = 0; intento < 20; intento += 1) {
            const respuesta = await getDocumentBatch(id);
            setDetail(respuesta.data);
            if (respuesta.data.status === "done" || respuesta.data.status === "failed") {
                return respuesta.data;
            }
            await new Promise((resolve) => setTimeout(resolve, 400));
        }
        const respuesta = await getDocumentBatch(id);
        setDetail(respuesta.data);
        return respuesta.data;
    }, []);

    useEffect(() => {
        refrescarLista()
            .catch((fallo) => setError(mensaje(fallo)))
            .finally(() => setCargandoLista(false));
    }, [refrescarLista]);

    useEffect(() => {
        if (selectedId) void cargarDetalle(selectedId);
    }, [selectedId, cargarDetalle]);

    const alSeleccionarArchivos = (event: ChangeEvent<HTMLInputElement>) => {
        setFiles(Array.from(event.target.files ?? []));
    };

    const subir = async () => {
        if (files.length === 0) {
            setError("Elegí al menos un archivo para subir");
            return;
        }
        setSubiendo(true);
        setError(null);
        setAviso(null);
        try {
            const respuesta = await uploadDocuments(files, referencia.trim() || undefined);
            setSelectedId(respuesta.data.id);
            await refrescarLista();
            const procesado = await esperarProcesamiento(respuesta.data.id);
            await refrescarLista();
            setAviso(procesado.status === "done"
                ? `Carga ${procesado.id} procesada: ${procesado.documentos.length} documento(s).`
                : `Carga ${procesado.id} finalizó con estado ${procesado.status}.`);
            setFiles([]);
            setReferencia("");
        } catch (fallo) {
            setError(mensaje(fallo));
        } finally {
            setSubiendo(false);
        }
    };

    const validar = async () => {
        if (!selectedId || !detail) return;
        setValidando(true);
        setError(null);
        setAviso(null);
        try {
            await validateDocumentBatch(selectedId, contextoDeDetalle(detail));
            await cargarDetalle(selectedId);
            await refrescarLista();
            setAviso("Validación actualizada con los datos leídos del legajo.");
        } catch (fallo) {
            setError(mensaje(fallo));
        } finally {
            setValidando(false);
        }
    };

    return (
        <>
            <Topbar title="Validación documental" breadcrumb="OCR" />
            <div className="ocr-page">
                <header className="ocr-page__intro">
                    <div>
                        <h2>Legajos leídos por el back</h2>
                        <p>Las cargas, extracciones y semáforos vienen de `/documents`; el turnero no se modifica.</p>
                    </div>
                    <Button variant="secondary" onClick={() => void refrescarLista().catch((fallo) => setError(mensaje(fallo)))}>
                        Actualizar
                    </Button>
                </header>

                {error ? <Alert tone="error" title="No pudimos completar la operación">{error}</Alert> : null}
                {aviso ? <Alert tone="info" title="Listo">{aviso}</Alert> : null}

                <div className="ocr-page__layout">
                    <Card title="Cargas" subtitle="Legajos sembrados y subidas nuevas" padded={false}>
                        {cargandoLista ? (
                            <div className="ocr-page__skeletons">
                                <Skeleton height={18} width="70%" />
                                <Skeleton height={18} width="85%" />
                                <Skeleton height={18} width="60%" />
                            </div>
                        ) : (
                            <Table
                                rows={batches}
                                rowKey={(batch) => batch.id}
                                onRowClick={(batch) => setSelectedId(batch.id)}
                                empty="Todavía no hay cargas de documentos"
                                columns={[
                                    {
                                        header: "Referencia",
                                        cell: (batch: DocumentBatch) => (
                                            <div className="ocr-page__ref">
                                                <strong>{batch.referencia ?? batch.id}</strong>
                                                <span>{batch.id}</span>
                                            </div>
                                        ),
                                        wrap: true
                                    },
                                    { header: "Tipo", cell: (batch: DocumentBatch) => batch.entityType },
                                    {
                                        header: "Semáforo",
                                        cell: (batch: DocumentBatch) => (
                                            <Badge tone={tono(batch.semaforoEfectivo)} dot>
                                                {SEMAFORO_LABEL[batch.semaforoEfectivo]}
                                            </Badge>
                                        )
                                    },
                                    { header: "Docs", cell: (batch: DocumentBatch) => String(batch.tipoDocumentos.length), align: "right" },
                                    { header: "Creado", cell: (batch: DocumentBatch) => fecha(batch.createdAt), muted: true }
                                ]}
                            />
                        )}
                    </Card>

                    <div className="ocr-page__side">
                        <Card title="Subir legajo" subtitle="El OCR corre en segundo plano">
                            <div className="ocr-page__upload">
                                <Field label="Archivos" hint="JPG, PNG, WEBP o PDF · hasta 10 archivos">
                                    <input
                                        className="ocr-page__file"
                                        type="file"
                                        multiple
                                        accept=".jpg,.jpeg,.png,.webp,.pdf"
                                        onChange={alSeleccionarArchivos}
                                    />
                                </Field>
                                <Field label="Referencia" htmlFor="ocr-referencia">
                                    <Input
                                        id="ocr-referencia"
                                        value={referencia}
                                        placeholder="Ej.: Legajo de prueba"
                                        onChange={(event) => setReferencia(event.target.value)}
                                    />
                                </Field>
                                {files.length ? <p className="ocr-page__files">{files.length} archivo(s) seleccionado(s)</p> : null}
                                <Button fullWidth loading={subiendo} disabled={files.length === 0} onClick={() => void subir()}>
                                    Subir y leer documentos
                                </Button>
                            </div>
                        </Card>

                        {detail ? (
                            <Card
                                title="Resultado"
                                subtitle={detail.id}
                                actions={
                                    <Button size="sm" variant="secondary" loading={validando} onClick={() => void validar()}>
                                        Validar
                                    </Button>
                                }
                            >
                                <div className="ocr-page__result">
                                    <div className="ocr-page__badges">
                                        <Badge tone={tono(detail.semaforoEfectivo)} dot>
                                            {SEMAFORO_LABEL[detail.semaforoEfectivo]}
                                        </Badge>
                                        <Badge tone="neutral">{detail.status}</Badge>
                                        <Badge tone={detail.puedeEmitirQr ? "success" : "neutral"}>
                                            {detail.puedeEmitirQr ? "Habilita QR" : "Sin QR"}
                                        </Badge>
                                    </div>
                                    <Alert tone={tonoAlerta(detail.semaforoEfectivo)} title={`Semáforo ${SEMAFORO_LABEL[detail.semaforoEfectivo]}`}>
                                        {detail.validation
                                            ? `${detail.validation.checks.length} chequeos · ${detail.validation.apto ? "apto" : "no apto"}`
                                            : "Todavía no hay validación guardada para esta carga."}
                                    </Alert>
                                    {detail.error ? <Alert tone="error" title="Error de lectura">{detail.error}</Alert> : null}
                                </div>
                            </Card>
                        ) : null}
                    </div>
                </div>

                {cargandoDetalle ? (
                    <Card title="Documentos extraídos">
                        <div className="ocr-page__skeletons">
                            <Skeleton height={18} width="90%" />
                            <Skeleton height={18} width="75%" />
                        </div>
                    </Card>
                ) : detail ? (
                    <>
                        {detail.documentos.length === 0 ? (
                            <EmptyState
                                icon="file-text"
                                title="Sin documentos detectados"
                                description="La carga todavía se está procesando o no se pudo leer."
                            />
                        ) : (
                            <div className="ocr-page__docs">
                                {detail.documentos.map((doc, index) => (
                                    <Card
                                        key={`${doc.tipo}-${doc.pagina}-${index}`}
                                        title={etiqueta(doc.tipo)}
                                        subtitle={`Página ${doc.pagina} · confianza ${Math.round(doc.confianza * 100)}%`}
                                        actions={<Badge tone={doc.estado === "rechazado" ? "error" : doc.estado === "aprobado" ? "success" : "neutral"}>{doc.estado ?? "detectado"}</Badge>}
                                    >
                                        <dl className="ocr-page__datos">
                                            {Object.entries(doc.datos).map(([clave, contenido]) => (
                                                <div key={clave}>
                                                    <dt>{etiqueta(clave)}</dt>
                                                    <dd>{valor(contenido)}</dd>
                                                </div>
                                            ))}
                                        </dl>
                                    </Card>
                                ))}
                            </div>
                        )}

                        {detail.validation?.checks.length ? (
                            <Card title="Chequeos de validación" subtitle={detail.validation.fechaReferencia} padded={false}>
                                <Table
                                    rows={detail.validation.checks}
                                    rowKey={(check, index) => `${check.code}-${index}`}
                                    empty="Sin chequeos"
                                    columns={[
                                        {
                                            header: "Nivel",
                                            cell: (check) => (
                                                <Badge tone={check.severity === "error" ? "error" : check.severity === "warning" ? "warning" : "neutral"}>
                                                    {check.severity}
                                                </Badge>
                                            )
                                        },
                                        { header: "Documento", cell: (check) => check.documento ?? "—" },
                                        { header: "Mensaje", cell: (check) => check.message, wrap: true },
                                        { header: "Esperado", cell: (check) => check.esperado ?? "—", muted: true },
                                        { header: "Obtenido", cell: (check) => check.obtenido ?? "—", muted: true }
                                    ]}
                                />
                            </Card>
                        ) : null}
                    </>
                ) : null}
            </div>
        </>
    );
}
