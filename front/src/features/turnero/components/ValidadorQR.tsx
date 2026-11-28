import { useState } from "react";
import type { FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { Alert, Button, Card, Field, Input, Select } from "../../../design-system";
import { columna } from "../estilos";
import { useTurnero } from "../store/useTurnero";

export function ValidadorQR() {
    const [parametros] = useSearchParams();
    const { estado, validar } = useTurnero();
    const [codigo, setCodigo] = useState(parametros.get("token") ?? "");

    const turnoEncontrado = estado.turnos.find(
        (turno) => turno.qrToken === codigo.trim() || turno.turnoId === codigo.trim()
    );

    const enviar = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();
        validar(codigo);
    };

    return (
        <Card
            title="Validar pase en portería"
            subtitle="Escaneá el QR, pegá el token o elegí el turno: el estado pasa a INGRESADO en la grilla del silo."
        >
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
                <Button type="submit" iconStart="shield-check" fullWidth disabled={codigo.trim().length === 0}>
                    Validar e ingresar
                </Button>
            </form>
        </Card>
    );
}
