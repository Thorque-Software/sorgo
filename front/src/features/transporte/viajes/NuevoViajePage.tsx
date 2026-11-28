import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, Button, Card, DatePicker, Field, IconButton, Input, SegmentedControl, Select, Skeleton, TimePicker, Topbar } from "../../../design-system";
import { crearViaje, getOpcionesDeViaje } from "../../../api/transporte";
import type { Grano, OpcionesDeViaje } from "../../../api/transporte";
import { useRecurso } from "../../../lib/useRecurso";
import { useToast } from "../../../notifications/ToastProvider";
import { PageBody } from "../../../layout/PageBody";
import { formatKg } from "../../../lib/format";
import { CARGA_MAXIMA_KG, cargaTotal, faltantes, useAltaDeViaje } from "./useAltaDeViaje";

const GRANOS: { value: Grano; label: string }[] = [
    { value: "Sorgo", label: "Sorgo" },
    { value: "Soja", label: "Soja" },
    { value: "Maiz", label: "Maíz" },
    { value: "Trigo", label: "Trigo" }
];

const ESTADO_CAMIONERO = { en_viaje: "en viaje", disponible: "disponible", sin_viajes: "sin viajes" } as const;

function Destinos({ opciones, alta }: { opciones: OpcionesDeViaje; alta: ReturnType<typeof useAltaDeViaje> }) {
    const nombreDe = (id: number) => opciones.silos.find((s) => s.id === id)?.nombre ?? "";
    const elegidos = alta.formulario.destinos.map((d) => d.silo);
    const disponibles = opciones.silos.filter((s) => !elegidos.includes(s.id));
    const total = cargaTotal(alta.formulario.destinos);

    return (
        <Field label="Destinos y carga" htmlFor="viaje-destino" hint="En el orden en que los visita, con los kilos que baja en cada silo. Cada silo le da turno cuando sale.">
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
                {alta.formulario.destinos.length > 0 ? (
                    <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
                        {alta.formulario.destinos.map(({ silo, kg }, i) => (
                            <li
                                key={silo}
                                style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", padding: "var(--space-2) var(--space-3)", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-sm)" }}
                            >
                                <span style={{ fontWeight: "var(--weight-semibold)", minWidth: 20 }}>{i + 1}.</span>
                                <span style={{ flex: 1, minWidth: 0 }}>{nombreDe(silo)}</span>
                                <div style={{ width: 120, display: "flex", alignItems: "center", gap: "var(--space-1)" }}>
                                    <Input
                                        aria-label={`Kilos a descargar en ${nombreDe(silo)}`}
                                        inputMode="numeric"
                                        value={kg}
                                        style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}
                                        onChange={(e) => alta.cambiarKg(silo, e.target.value)}
                                    />
                                    <span style={{ fontSize: "var(--text-sm)", color: "var(--text-muted)" }}>kg</span>
                                </div>
                                <IconButton icon="chevron-up" label={`Subir ${nombreDe(silo)}`} size="sm" disabled={i === 0} onClick={() => alta.subirDestino(i)} />
                                <IconButton icon="x" label={`Quitar ${nombreDe(silo)}`} size="sm" onClick={() => alta.quitarDestino(silo)} />
                            </li>
                        ))}
                    </ol>
                ) : null}
                {alta.formulario.destinos.length > 0 ? (
                    <p style={{ fontSize: "var(--text-sm)", color: total > CARGA_MAXIMA_KG ? "var(--text-error)" : "var(--text-muted)", textAlign: "right" }}>
                        Carga total {formatKg(total)} de {formatKg(CARGA_MAXIMA_KG)} posibles
                    </p>
                ) : null}
                {disponibles.length > 0 ? (
                    <Select
                        id="viaje-destino"
                        value=""
                        placeholder={alta.formulario.destinos.length === 0 ? "Elegí el primer destino" : "Sumar otra parada"}
                        options={disponibles.map((s) => ({ value: String(s.id), label: s.nombre }))}
                        onChange={(e) => e.target.value && alta.sumarDestino(Number(e.target.value))}
                    />
                ) : null}
            </div>
        </Field>
    );
}

// El back espera un solo instante; día y hora se eligen por separado y la salida queda vacía hasta tener los dos.
function SalidaPrevista({ salida, onCambiar }: { salida: string; onCambiar: (salida: string) => void }) {
    const [fecha, setFecha] = useState(salida.slice(0, 10));
    const [hora, setHora] = useState(salida.slice(11, 16));
    const cambiar = (nuevaFecha: string, nuevaHora: string) => {
        setFecha(nuevaFecha);
        setHora(nuevaHora);
        onCambiar(nuevaFecha && nuevaHora ? `${nuevaFecha}T${nuevaHora}` : "");
    };

    return (
        <div style={{ display: "grid", gap: "var(--space-3)", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))" }}>
            <Field label="Día de salida" htmlFor="viaje-salida-dia" required>
                <DatePicker id="viaje-salida-dia" value={fecha} onChange={(e) => cambiar(e.target.value, hora)} />
            </Field>
            <Field label="Hora de salida" htmlFor="viaje-salida-hora" required>
                <TimePicker id="viaje-salida-hora" value={hora} onChange={(e) => cambiar(fecha, e.target.value)} />
            </Field>
        </div>
    );
}

function Formulario({ opciones }: { opciones: OpcionesDeViaje }) {
    const navigate = useNavigate();
    const { showToast } = useToast();
    const alta = useAltaDeViaje({
        crear: crearViaje,
        alCrear: (mensaje) => {
            showToast("success", mensaje);
            navigate("/transporte");
        }
    });
    const { formulario, cambiar } = alta;
    const faltan = faltantes(formulario);

    const enviar = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();
        if (faltan.length === 0) alta.enviar();
    };

    return (
        <form onSubmit={enviar} style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
            <Card title="Quién y con qué">
                <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
                    <Field label="Camionero" htmlFor="viaje-chofer" required>
                        <Select
                            id="viaje-chofer"
                            value={formulario.chofer}
                            placeholder="Elegí un camionero"
                            options={opciones.choferes.map((c) => ({ value: String(c.id), label: `${c.apellido}, ${c.nombre} · ${ESTADO_CAMIONERO[c.estado]}` }))}
                            onChange={(e) => cambiar("chofer", e.target.value)}
                        />
                    </Field>
                    <Field label="Camión" htmlFor="viaje-vehiculo" required>
                        <Select
                            id="viaje-vehiculo"
                            value={formulario.vehiculo}
                            placeholder="Elegí un camión"
                            options={opciones.vehiculos.map((v) => ({ value: String(v.id), label: `${v.patenteTractor} · acoplado ${v.patenteAcoplado}` }))}
                            onChange={(e) => cambiar("vehiculo", e.target.value)}
                        />
                    </Field>
                </div>
            </Card>

            <Card title="Recorrido">
                <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
                    <Field label="Sale de" htmlFor="viaje-origen" required>
                        <Select
                            id="viaje-origen"
                            value={formulario.origen}
                            placeholder="Elegí el acopio"
                            options={opciones.acopios.map((a) => ({ value: a.id, label: a.nombre }))}
                            onChange={(e) => cambiar("origen", e.target.value)}
                        />
                    </Field>
                    <Destinos opciones={opciones} alta={alta} />
                    <SalidaPrevista salida={formulario.salida} onCambiar={(salida) => cambiar("salida", salida)} />
                </div>
            </Card>

            <Card title="Carga">
                <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
                    <Field label="CTG de la carta de porte" htmlFor="viaje-ctg" hint="11 dígitos. Sin CTG el silo no puede dar turno." required>
                        <Input
                            id="viaje-ctg"
                            inputMode="numeric"
                            maxLength={11}
                            value={formulario.ctg}
                            style={{ fontFamily: "var(--font-mono)" }}
                            onChange={(e) => cambiar("ctg", e.target.value.replace(/\D/g, ""))}
                        />
                    </Field>
                    <Field label="Grano" htmlFor="viaje-grano">
                        <SegmentedControl id="viaje-grano" options={GRANOS} value={formulario.grano} onChange={(valor) => cambiar("grano", valor as Grano)} />
                    </Field>
                </div>
            </Card>

            {alta.error ? (
                <Alert tone="error" title="No pudimos cargar el viaje">
                    {alta.error}
                </Alert>
            ) : null}

            <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
                <Button type="submit" size="lg" iconStart="route" loading={alta.enviando} disabled={faltan.length > 0}>
                    Cargar viaje
                </Button>
                {faltan.length > 0 ? (
                    <p style={{ fontSize: "var(--text-sm)", color: "var(--text-muted)" }}>Falta completar {faltan.join(", ")}.</p>
                ) : null}
            </div>
        </form>
    );
}

export function NuevoViajePage() {
    const { estado, recargar } = useRecurso(getOpcionesDeViaje);

    return (
        <>
            <Topbar title="Cargar viaje" />
            <PageBody>
                {estado.tipo === "cargando" ? <Skeleton height={420} radius="var(--radius-md)" /> : null}
                {estado.tipo === "error" || estado.tipo === "no-encontrado" ? (
                    <>
                        <Alert tone="error" title="No pudimos cargar los datos del formulario">
                            {estado.mensaje}
                        </Alert>
                        <Button onClick={recargar}>Probar de nuevo</Button>
                    </>
                ) : null}
                {estado.tipo === "listo" ? <Formulario opciones={estado.dato} /> : null}
            </PageBody>
        </>
    );
}
