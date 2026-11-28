import { useCallback, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { Alert, Button, Card, Field, Input, Select } from "../../../design-system";
import type { IngresoValidado } from "../../../api/turnero";
import { diaCorto } from "../calendario";
import { columna } from "../estilos";
import { useTurnero } from "../store/useTurnero";
import { EscanerQR } from "./EscanerQR";
import { PaseValidado } from "./PaseValidado";

// La cámara repite el mismo QR muchas veces por segundo y el input puede
// disparar varias veces: el mismo código no se manda de nuevo hasta que pase
// esta ventana. Si el turno se creó después de que la portería abrió la
// pantalla, el reintento automático lo encuentra igual.
const ESPERA_ENTRE_INTENTOS_MS = 8000;

export function ValidadorQR() {
    const [parametros] = useSearchParams();
    const { estado, validar, feedback } = useTurnero();
    const [codigo, setCodigo] = useState(parametros.get("token") ?? "");
    const [ingreso, setIngreso] = useState<IngresoValidado | null>(null);
    const [manual, setManual] = useState(Boolean(parametros.get("token")));
    const ultimoIntento = useRef<{ codigo: string; momento: number } | null>(null);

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

    // El servidor es la única fuente de verdad: no se filtra contra la lista
    // local, que puede no tener el turno recién creado. `manual` es un gesto
    // deliberado (elegir, pegar o Enter) y no espera la ventana.
    const ingresarSiNuevo = useCallback(
        (valor: string, manual = false) => {
            const limpio = valor.trim();
            if (!limpio) return;

            const ultimo = ultimoIntento.current;
            const reciente = ultimo?.codigo === limpio && Date.now() - ultimo.momento < ESPERA_ENTRE_INTENTOS_MS;
            if (!manual && reciente) return;

            ultimoIntento.current = { codigo: limpio, momento: Date.now() };
            void ingresar(limpio);
        },
        [ingresar]
    );

    const cerrar = () => {
        setIngreso(null);
        setCodigo("");
        ultimoIntento.current = null;
    };

    const enviar = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();
        ingresarSiNuevo(codigo, true);
    };

    const alPresionarTecla = (evento: KeyboardEvent<HTMLInputElement>) => {
        if (evento.key !== "Enter") return;
        evento.preventDefault();
        ingresarSiNuevo(codigo, true);
    };

    // Con el ingreso confirmado la pantalla pasa a mostrar la ficha del camión;
    // la cámara se apaga hasta que el operador pida el próximo.
    if (ingreso) return <PaseValidado ingreso={ingreso} onCerrar={cerrar} />;

    const turnoDelCodigo = estado.turnos.find(
        (turno) => turno.qrToken === codigo.trim() || turno.turnoId === codigo.trim()
    );

    return (
        <Card
            title="Dar ingreso en portería"
            subtitle="Escaneá el QR del parabrisas. El pase ya trae el turno."
        >
            <div style={columna}>
                {feedback?.tono === "error" ? (
                    <Alert tone="error" title="No se pudo dar ingreso">
                        {feedback.mensaje}
                    </Alert>
                ) : null}

                <EscanerQR alLeer={ingresarSiNuevo} />

                <div style={{ display: "flex", justifyContent: "center" }}>
                    <Button
                        variant="ghost"
                        size="sm"
                        iconStart={manual ? "chevron-up" : "pencil"}
                        onClick={() => setManual((abierto) => !abierto)}
                    >
                        {manual ? "Ocultar la carga a mano" : "Cargar el pase a mano"}
                    </Button>
                </div>

                {manual ? (
                    <>

                        <form onSubmit={enviar} style={columna}>
                            <Field
                                label="Camión con turno"
                                htmlFor="turnero-validar-seleccion"
                                hint="Al elegirlo, entra."
                            >
                                <Select
                                    id="turnero-validar-seleccion"
                                    placeholder="Elegí un camión"
                                    value={turnoDelCodigo?.turnoId ?? ""}
                                    options={[...estado.turnos]
                                        .sort((uno, dos) => uno.fecha.localeCompare(dos.fecha) || uno.slotInicio.localeCompare(dos.slotInicio))
                                        .map((turno) => ({
                                            value: turno.turnoId,
                                            label: `${turno.patente} · ${diaCorto(turno.fecha)} ${turno.slotInicio} · CTG ${turno.cpe}`
                                        }))}
                                    onChange={(evento) => {
                                        const { value } = evento.target;
                                        setCodigo(value);
                                        ingresarSiNuevo(value, true);
                                    }}
                                />
                            </Field>
                            <Field
                                label="Código del pase"
                                htmlFor="turnero-validar-codigo"
                                hint="Está debajo del QR. Al pegarlo, entra."
                            >
                                <Input
                                    id="turnero-validar-codigo"
                                    value={codigo}
                                    iconStart="qr-code"
                                    onChange={(evento) => setCodigo(evento.target.value)}
                                    onPaste={(evento) => {
                                        const pegado = evento.clipboardData.getData("text").trim();
                                        setCodigo(pegado);
                                        ingresarSiNuevo(pegado, true);
                                    }}
                                    autoComplete="off"
                                    onKeyDown={alPresionarTecla}
                                />
                            </Field>
                            <span>
                                <Button type="submit" variant="secondary" iconStart="shield-check" className="turnero-boton-principal" disabled={!codigo.trim()}>
                                    Dar ingreso
                                </Button>
                            </span>
                        </form>
                    </>
                ) : null}
            </div>
        </Card>
    );
}