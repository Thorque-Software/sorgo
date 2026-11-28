import { useCallback, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { Alert, Button, Card, Field, Input, Select } from "../../../design-system";
import { columna } from "../estilos";
import { useTurnero } from "../store/useTurnero";
import { EscanerQR } from "./EscanerQR";

export function ValidadorQR() {
    const [parametros] = useSearchParams();
    const { estado, validar } = useTurnero();
    const [codigo, setCodigo] = useState(parametros.get("token") ?? "");
    const [validando, setValidando] = useState(false);
    // La cámara entrega el mismo QR muchas veces por segundo: cada código se
    // valida una sola vez. Si falla, el operador lo reintenta con el botón.
    const ultimoEscaneado = useRef<string | null>(null);

    const turnoEncontrado = estado.turnos.find(
        (turno) => turno.qrToken === codigo.trim() || turno.turnoId === codigo.trim()
    );

    const ingresar = useCallback(
        async (valor: string) => {
            const limpio = valor.trim();
            if (!limpio) return;

            setCodigo(limpio);
            setValidando(true);
            await validar(limpio);
            setValidando(false);
        },
        [validar]
    );

    const alEscanear = useCallback(
        (leido: string) => {
            const limpio = leido.trim();
            if (!limpio || limpio === ultimoEscaneado.current) return;

            ultimoEscaneado.current = limpio;
            void ingresar(limpio);
        },
        [ingresar]
    );

    const enviar = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();
        void ingresar(codigo);
    };

    return (
        <Card
            title="Validar pase en portería"
            subtitle="Escaneá el QR con la cámara o cargá el código a mano: el turno pasa a INGRESADO en la grilla del silo."
        >
            <div style={columna}>
                <EscanerQR alLeer={alEscanear} />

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
                        o a mano
                    </span>
                    <span style={{ flex: 1, height: 1, background: "var(--border-subtle)" }} />
                </div>

                <form onSubmit={enviar} style={columna}>
                    <Field label="Turno asignado" htmlFor="turnero-validar-seleccion">
                        <Select
                            id="turnero-validar-seleccion"
                            placeholder="Elegir turno"
                            value={turnoEncontrado?.turnoId ?? ""}
                            options={estado.turnos.map((turno) => ({
                                value: turno.turnoId,
                                label: `${turno.fecha} · ${turno.patente} · ${turno.slotInicio} · CTG ${turno.cpe}`
                            }))}
                            onChange={(evento) => setCodigo(evento.target.value)}
                        />
                    </Field>
                    <Field
                        label="Token QR / turnoId"
                        htmlFor="turnero-validar-codigo"
                        hint="El QR contiene el token; si no hay cámara, pegalo acá."
                    >
                        <Input
                            id="turnero-validar-codigo"
                            value={codigo}
                            iconStart="qr-code"
                            onChange={(evento) => setCodigo(evento.target.value)}
                        />
                    </Field>
                    {turnoEncontrado ? (
                        <Alert tone="info" title="Pase encontrado">
                            {turnoEncontrado.patente} · dársena {turnoEncontrado.darsena} · {turnoEncontrado.estado}
                        </Alert>
                    ) : null}
                    <Button
                        type="submit"
                        iconStart="shield-check"
                        fullWidth
                        disabled={codigo.trim().length === 0}
                        loading={validando}
                    >
                        Validar e ingresar
                    </Button>
                </form>
            </div>
        </Card>
    );
}
