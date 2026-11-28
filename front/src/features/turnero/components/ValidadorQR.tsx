import { useCallback, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { Alert, Card, Field, Input, Select } from "../../../design-system";
import type { IngresoValidado } from "../../../api/turnero";
import { columna } from "../estilos";
import { useTurnero } from "../store/useTurnero";
import { EscanerQR } from "./EscanerQR";
import { PaseValidado } from "./PaseValidado";

export function ValidadorQR() {
    const [parametros] = useSearchParams();
    const { estado, validar, feedback } = useTurnero();
    const [codigo, setCodigo] = useState(parametros.get("token") ?? "");
    const [noEncontrado, setNoEncontrado] = useState<string | null>(null);
    const [ingreso, setIngreso] = useState<IngresoValidado | null>(null);
    // La cámara repite el mismo QR muchas veces por segundo y el input puede
    // disparar varias veces: cada código se asigna una sola vez.
    const ultimoEnviado = useRef<string | null>(null);

    const ingresar = useCallback(
        async (valor: string) => {
            const limpio = valor.trim();
            if (!limpio) return;

            setCodigo(limpio);
            setIngreso(null);
            const resultado = await validar(limpio);
            setIngreso(resultado);
        },
        [validar]
    );

    // Se dispara apenas hay un código de un turno del silo: no hace falta
    // apretar nada. Si el código no es de acá, avisa sin ir al servidor.
    const asignarSiExiste = useCallback(
        (valor: string) => {
            const limpio = valor.trim();
            if (!limpio) {
                setNoEncontrado(null);
                return;
            }

            const existe = estado.turnos.some((turno) => turno.qrToken === limpio || turno.turnoId === limpio);
            if (!existe) {
                setNoEncontrado("No hay un turno con ese código en este silo.");
                return;
            }

            setNoEncontrado(null);
            if (ultimoEnviado.current === limpio) return;

            ultimoEnviado.current = limpio;
            void ingresar(limpio);
        },
        [estado.turnos, ingresar]
    );

    const cerrar = () => {
        setIngreso(null);
        setCodigo("");
        setNoEncontrado(null);
        ultimoEnviado.current = null;
    };

    const enviar = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();
        asignarSiExiste(codigo);
    };

    const alPresionarTecla = (evento: KeyboardEvent<HTMLInputElement>) => {
        if (evento.key !== "Enter") return;
        evento.preventDefault();
        asignarSiExiste(codigo);
    };

    // Con el ingreso confirmado la pantalla pasa a mostrar la ficha del camión;
    // la cámara se apaga hasta que el operador pida el próximo.
    if (ingreso) return <PaseValidado ingreso={ingreso} onCerrar={cerrar} />;

    const turnoDelCodigo = estado.turnos.find(
        (turno) => turno.qrToken === codigo.trim() || turno.turnoId === codigo.trim()
    );

    return (
        <Card
            title="Validar pase en portería"
            subtitle="Escaneá el QR y el ingreso se asigna solo: se muestra la ficha del camión con el primer hueco libre."
        >
            <div style={columna}>
                {feedback?.tono === "error" ? (
                    <Alert tone="error" title="No se pudo validar el pase">
                        {feedback.mensaje}
                    </Alert>
                ) : null}

                <EscanerQR alLeer={asignarSiExiste} />

                <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
                    <span style={{ flex: 1, height: 1, background: "var(--border-subtle)" }} />
                    <span
                        style={{
                            fontSize: "var(--text-xs)",
                            letterSpacing: "var(--tracking-caps)",
                            textTransform: "uppercase",
                            color: "var(--text-muted)"
                        }}
                    >
                        o sin cámara
                    </span>
                    <span style={{ flex: 1, height: 1, background: "var(--border-subtle)" }} />
                </div>

                <form onSubmit={enviar} style={columna}>
                    <Field label="Turno asignado" htmlFor="turnero-validar-seleccion" hint="Al elegirlo se asigna solo.">
                        <Select
                            id="turnero-validar-seleccion"
                            placeholder="Elegir turno"
                            value={turnoDelCodigo?.turnoId ?? ""}
                            options={estado.turnos.map((turno) => ({
                                value: turno.turnoId,
                                label: `${turno.fecha} · ${turno.patente} · ${turno.slotInicio} · CTG ${turno.cpe}`
                            }))}
                            onChange={(evento) => {
                                const { value } = evento.target;
                                setCodigo(value);
                                asignarSiExiste(value);
                            }}
                        />
                    </Field>
                    <Field
                        label="Token QR / turnoId"
                        htmlFor="turnero-validar-codigo"
                        hint="Pegá el token y se asigna solo."
                    >
                        <Input
                            id="turnero-validar-codigo"
                            value={codigo}
                            iconStart="qr-code"
                            invalid={Boolean(noEncontrado)}
                            onChange={(evento) => {
                                setCodigo(evento.target.value);
                                setNoEncontrado(null);
                            }}
                            onPaste={(evento) => {
                                const pegado = evento.clipboardData.getData("text").trim();
                                setCodigo(pegado);
                                asignarSiExiste(pegado);
                            }}
                            onKeyDown={alPresionarTecla}
                        />
                    </Field>
                    {noEncontrado ? (
                        <Alert tone="warning" title="No encontramos ese pase">
                            {noEncontrado}
                        </Alert>
                    ) : null}
                </form>
            </div>
        </Card>
    );
}
