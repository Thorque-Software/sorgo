import { useState } from "react";
import type { FormEvent } from "react";
import { Alert, Button, Dialog, Field, Input, Switch, TimePicker } from "../../../design-system";
import { diaLargo } from "../calendario";
import { columna, grillaFormulario } from "../estilos";
import { guardarConfiguracionDia } from "../engine/turneroEngine";
import type { ConfiguracionDia as DatosDia } from "../engine/types";
import { useTurnero } from "../store/useTurnero";

const DIA_POR_DEFECTO: DatosDia = {
    habilitado: false,
    apertura: "08:00",
    cierre: "18:00",
    cupoMaximo: 2,
    darsenas: [1, 2]
};

type Formulario = {
    habilitado: boolean;
    apertura: string;
    cierre: string;
    cupoMaximo: string;
    darsenas: string;
};

function aFormulario(dia: DatosDia): Formulario {
    return {
        habilitado: dia.habilitado,
        apertura: dia.apertura,
        cierre: dia.cierre,
        cupoMaximo: String(dia.cupoMaximo),
        darsenas: dia.darsenas.join(", ")
    };
}

function aCambios(formulario: Formulario): Partial<DatosDia> {
    return {
        habilitado: formulario.habilitado,
        apertura: formulario.apertura,
        cierre: formulario.cierre,
        cupoMaximo: Number(formulario.cupoMaximo),
        darsenas: formulario.darsenas
            .split(",")
            .map((valor) => Number(valor.trim()))
            .filter((numero) => Number.isInteger(numero) && numero > 0)
    };
}

const ID_FORMULARIO = "turnero-horario-dia";

export function ConfiguracionDia({ fecha, onCerrar }: { fecha: string; onCerrar: () => void }) {
    const { estado, configurarDia } = useTurnero();
    const diaGuardado = estado.configuracion.dias[fecha];
    const [formulario, setFormulario] = useState<Formulario>(() => aFormulario(diaGuardado ?? DIA_POR_DEFECTO));
    const [error, setError] = useState<string | null>(null);

    function actualizar<K extends keyof Formulario>(clave: K, valor: Formulario[K]) {
        setFormulario((actual) => ({ ...actual, [clave]: valor }));
    }

    const guardar = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();
        const cambios = aCambios(formulario);
        // Se prueba antes de despachar: si el motor lo rechaza, el diálogo queda abierto con lo que se escribió.
        const prueba = guardarConfiguracionDia(estado, fecha, cambios);
        if (!prueba.ok) {
            setError(prueba.mensaje);
            return;
        }
        configurarDia(fecha, cambios);
        onCerrar();
    };

    return (
        <Dialog
            title={`Horario del ${diaLargo(fecha).toLowerCase()}`}
            description="Los cambios valen para los turnos que se den desde ahora."
            onClose={onCerrar}
            footer={
                <>
                    <Button variant="secondary" onClick={onCerrar}>
                        Cancelar
                    </Button>
                    <Button type="submit" form={ID_FORMULARIO} iconStart="check">
                        Guardar horario
                    </Button>
                </>
            }
        >
            <form id={ID_FORMULARIO} onSubmit={guardar} style={columna}>
                <Switch
                    label="Día abierto para descargas"
                    checked={formulario.habilitado}
                    onChange={(evento) => actualizar("habilitado", evento.target.checked)}
                />
                <div style={grillaFormulario}>
                    <Field label="Abre" htmlFor="turnero-apertura" required>
                        <TimePicker
                            id="turnero-apertura"
                            value={formulario.apertura}
                            onChange={(evento) => actualizar("apertura", evento.target.value)}
                        />
                    </Field>
                    <Field label="Cierra" htmlFor="turnero-cierre" required>
                        <TimePicker
                            id="turnero-cierre"
                            value={formulario.cierre}
                            onChange={(evento) => actualizar("cierre", evento.target.value)}
                        />
                    </Field>
                    <Field label="Camiones a la vez" htmlFor="turnero-cupo" hint="Hasta uno por dársena" required>
                        <Input
                            id="turnero-cupo"
                            type="number"
                            min={1}
                            max={formulario.darsenas.split(",").length || 1}
                            value={formulario.cupoMaximo}
                            iconStart="truck"
                            onChange={(evento) => actualizar("cupoMaximo", evento.target.value)}
                        />
                    </Field>
                    <Field label="Dársenas" htmlFor="turnero-darsenas" hint="Números separados por coma: 1, 2" required>
                        <Input
                            id="turnero-darsenas"
                            value={formulario.darsenas}
                            inputMode="numeric"
                            onChange={(evento) => actualizar("darsenas", evento.target.value)}
                        />
                    </Field>
                </div>
                {error ? (
                    <Alert tone="error" title="No se guardó el horario">
                        {error}
                    </Alert>
                ) : null}
                {diaGuardado ? null : (
                    <Alert tone="info" title="Este día no tenía horario">
                        Al guardar, queda con estos datos.
                    </Alert>
                )}
            </form>
        </Dialog>
    );
}
