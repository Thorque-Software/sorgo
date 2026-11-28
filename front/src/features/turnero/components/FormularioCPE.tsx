import { useState } from "react";
import type { FormEvent } from "react";
import { Button, Card, DatePicker, Field, Input, Select, TimePicker } from "../../../design-system";
import { columna, grillaFormulario } from "../estilos";
import type { Grano, ViajeHabilitado } from "../engine/types";
import { fechaDeHoy } from "../store/hoy";
import { useTurnero } from "../store/useTurnero";

// Datos de ejemplo para cargar a mano un camión que llega sin viaje en la app.
const VIAJE_DEMO = {
    chofer: "Juan Pérez",
    patente: "AB 123 CD",
    cpe: "10987654321",
    grano: "Sorgo" as Grano,
    fechaCPE: fechaDeHoy(),
    horaSalidaCPE: "15:00",
    etaMinutos: 90
};

const GRANOS: Grano[] = ["Sorgo", "Soja", "Maiz", "Trigo"];

type Formulario = {
    chofer: string;
    patente: string;
    cpe: string;
    grano: Grano;
    fechaCPE: string;
    horaSalidaCPE: string;
    etaMinutos: string;
};

function estadoInicial(): Formulario {
    return {
        chofer: VIAJE_DEMO.chofer,
        patente: VIAJE_DEMO.patente,
        cpe: VIAJE_DEMO.cpe,
        grano: VIAJE_DEMO.grano,
        fechaCPE: VIAJE_DEMO.fechaCPE,
        horaSalidaCPE: VIAJE_DEMO.horaSalidaCPE,
        etaMinutos: String(VIAJE_DEMO.etaMinutos)
    };
}

export function FormularioCPE() {
    const { estado, asignar } = useTurnero();
    const [formulario, setFormulario] = useState<Formulario>(estadoInicial);

    function actualizar<K extends keyof Formulario>(clave: K, valor: Formulario[K]) {
        setFormulario((actual) => ({ ...actual, [clave]: valor }));
    }

    const enviar = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();
        const viaje: ViajeHabilitado = {
            cpe: formulario.cpe.trim(),
            chofer: formulario.chofer.trim(),
            patente: formulario.patente.trim(),
            grano: formulario.grano,
            siloId: estado.configuracion.siloId,
            fechaCPE: formulario.fechaCPE,
            horaSalidaCPE: formulario.horaSalidaCPE,
            etaMinutos: Number(formulario.etaMinutos)
        };
        asignar(viaje);
    };

    return (
        <Card
            title="Cargar un camión a mano"
            subtitle="Para el camión que llega sin viaje en la app. El turno va al primer horario libre desde que llega."
        >
            <form onSubmit={enviar} style={columna}>
                <div style={grillaFormulario}>
                    <Field label="Chofer" htmlFor="turnero-chofer" required>
                        <Input
                            id="turnero-chofer"
                            value={formulario.chofer}
                            iconStart="user-round"
                            autoComplete="off"
                            onChange={(evento) => actualizar("chofer", evento.target.value)}
                        />
                    </Field>
                    <Field label="Patente" htmlFor="turnero-patente" required>
                        <Input
                            id="turnero-patente"
                            value={formulario.patente}
                            iconStart="truck"
                            autoComplete="off"
                            onChange={(evento) => actualizar("patente", evento.target.value)}
                        />
                    </Field>
                    <Field label="CTG de la carta de porte" htmlFor="turnero-cpe" hint="11 números" required>
                        <Input
                            id="turnero-cpe"
                            value={formulario.cpe}
                            inputMode="numeric"
                            maxLength={11}
                            iconStart="file-check"
                            onChange={(evento) => actualizar("cpe", evento.target.value)}
                        />
                    </Field>
                    <Field label="Grano" htmlFor="turnero-grano" required>
                        <Select
                            id="turnero-grano"
                            value={formulario.grano}
                            options={GRANOS}
                            onChange={(evento) => actualizar("grano", evento.target.value as Grano)}
                        />
                    </Field>
                    <Field
                        label="Día de salida"
                        htmlFor="turnero-fecha-salida"
                        hint="Si ese día está cerrado, el turno pasa al próximo día abierto"
                        required
                    >
                        <DatePicker
                            id="turnero-fecha-salida"
                            value={formulario.fechaCPE}
                            onChange={(evento) => actualizar("fechaCPE", evento.target.value)}
                        />
                    </Field>
                    <Field label="Hora de salida" htmlFor="turnero-salida" required>
                        <TimePicker
                            id="turnero-salida"
                            step={5}
                            value={formulario.horaSalidaCPE}
                            onChange={(evento) => actualizar("horaSalidaCPE", evento.target.value)}
                        />
                    </Field>
                    <Field
                        label="Viaje hasta el silo"
                        htmlFor="turnero-eta"
                        hint="Con la ruta, el tramo de tierra y la lluvia"
                        required
                    >
                        <Input
                            id="turnero-eta"
                            type="number"
                            min={0}
                            value={formulario.etaMinutos}
                            iconStart="route"
                            suffix="min"
                            onChange={(evento) => actualizar("etaMinutos", evento.target.value)}
                        />
                    </Field>
                </div>
                <span>
                    <Button type="submit" iconStart="calendar" className="turnero-boton-principal">
                        Asignar turno
                    </Button>
                </span>
            </form>
        </Card>
    );
}