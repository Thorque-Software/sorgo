import { useState } from "react";
import type { FormEvent } from "react";
import { Alert, Badge, Button, Card, Field, Input, Select, Switch } from "../../../design-system";
import { grillaFormulario } from "../estilos";
import type { Grano, ViajeHabilitado } from "../engine/types";
import { fechaDeHoy } from "../store/hoy";

// Datos de ejemplo para cargar a mano un camión que llega sin viaje en la app.
const VIAJE_DEMO = {
    chofer: "Juan Pérez",
    patente: "AB 123 CD",
    cpe: "10987654321",
    grano: "Sorgo" as Grano,
    fechaCPE: fechaDeHoy(),
    horaSalidaCPE: "15:00",
    etaMinutos: 90,
    ocrHabilitado: true
};
import { useTurnero } from "../store/useTurnero";

const GRANOS: Grano[] = ["Sorgo", "Soja", "Maiz", "Trigo"];

type Formulario = {
    chofer: string;
    patente: string;
    cpe: string;
    grano: Grano;
    fechaCPE: string;
    horaSalidaCPE: string;
    etaMinutos: string;
    ocrHabilitado: boolean;
};

function estadoInicial(): Formulario {
    return {
        chofer: VIAJE_DEMO.chofer,
        patente: VIAJE_DEMO.patente,
        cpe: VIAJE_DEMO.cpe,
        grano: VIAJE_DEMO.grano,
        fechaCPE: VIAJE_DEMO.fechaCPE,
        horaSalidaCPE: VIAJE_DEMO.horaSalidaCPE,
        etaMinutos: String(VIAJE_DEMO.etaMinutos),
        ocrHabilitado: VIAJE_DEMO.ocrHabilitado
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
            ocrHabilitado: formulario.ocrHabilitado,
            fechaCPE: formulario.fechaCPE,
            horaSalidaCPE: formulario.horaSalidaCPE,
            etaMinutos: Number(formulario.etaMinutos)
        };
        asignar(viaje);
    };

    return (
        <Card
            title="Cargar un camión a mano"
            subtitle="El motor ubica el camión en el primer bloque libre según CTG y ETA real."
            actions={
                formulario.ocrHabilitado ? (
                    <Badge tone="success" icon="file-check">OCR en regla</Badge>
                ) : (
                    <Badge tone="warning" icon="file-clock">OCR pendiente</Badge>
                )
            }
        >
            <form onSubmit={enviar} style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
                <div style={grillaFormulario}>
                    <Field label="Chofer" htmlFor="turnero-chofer" required>
                        <Input
                            id="turnero-chofer"
                            value={formulario.chofer}
                            iconStart="user-round"
                            onChange={(evento) => actualizar("chofer", evento.target.value)}
                        />
                    </Field>
                    <Field label="Patente" htmlFor="turnero-patente" required>
                        <Input
                            id="turnero-patente"
                            value={formulario.patente}
                            iconStart="truck"
                            onChange={(evento) => actualizar("patente", evento.target.value)}
                        />
                    </Field>
                    <Field label="N° CTG / CPE" htmlFor="turnero-cpe" hint="11 dígitos" required>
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
                        label="Fecha de salida CPE"
                        htmlFor="turnero-fecha-salida"
                        hint="Si cae cerrado, salta al próximo día hábil"
                        required
                    >
                        <Input
                            id="turnero-fecha-salida"
                            type="date"
                            value={formulario.fechaCPE}
                            iconStart="calendar"
                            onChange={(evento) => actualizar("fechaCPE", evento.target.value)}
                        />
                    </Field>
                    <Field label="Hora de salida CPE" htmlFor="turnero-salida" required>
                        <Input
                            id="turnero-salida"
                            type="time"
                            value={formulario.horaSalidaCPE}
                            iconStart="clock"
                            onChange={(evento) => actualizar("horaSalidaCPE", evento.target.value)}
                        />
                    </Field>
                    <Field label="ETA real" htmlFor="turnero-eta" hint="OSRM + suelo + lluvia" required>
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
                <Switch
                    label="OCR habilitado"
                    checked={formulario.ocrHabilitado}
                    onChange={(evento) => actualizar("ocrHabilitado", evento.target.checked)}
                />
                {formulario.ocrHabilitado ? null : (
                    <Alert tone="warning" title="Falta documentación habilitada">
                        Sin OCR no se emite el turno: cargá la CPE/CTG y el legajo del chofer y del vehículo.
                    </Alert>
                )}
                <Button type="submit" iconStart="calendar" fullWidth>
                    Asignar turno con esta CPE
                </Button>
            </form>
        </Card>
    );
}
