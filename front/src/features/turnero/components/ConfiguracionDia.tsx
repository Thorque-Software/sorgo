import { useState } from "react";
import type { FormEvent } from "react";
import { Alert, Badge, Button, Card, Field, Input, Switch } from "../../../design-system";
import { formatDate } from "../../../lib/format";
import { grillaFormulario } from "../estilos";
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

export function ConfiguracionDia({ fecha }: { fecha: string }) {
    const { estado, configurarDia } = useTurnero();
    const diaGuardado = estado.configuracion.dias[fecha];
    const dia = diaGuardado ?? DIA_POR_DEFECTO;
    const [formulario, setFormulario] = useState<Formulario>(() => aFormulario(dia));

    function actualizar<K extends keyof Formulario>(clave: K, valor: Formulario[K]) {
        setFormulario((actual) => ({ ...actual, [clave]: valor }));
    }

    const guardar = (evento: FormEvent<HTMLFormElement>) => {
        evento.preventDefault();
        configurarDia(fecha, aCambios(formulario));
    };

    return (
        <Card
            title={`Configuración del ${formatDate(`${fecha}T12:00:00`)}`}
            subtitle="Los cambios rigen para nuevas asignaciones y reprogramaciones."
            actions={
                <Badge tone={dia.habilitado ? "success" : "warning"} dot>
                    {dia.habilitado ? "Día habilitado" : "Día cerrado"}
                </Badge>
            }
        >
            <form onSubmit={guardar} style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
                <Switch
                    label="Abrir este día para descargas"
                    checked={formulario.habilitado}
                    onChange={(evento) => actualizar("habilitado", evento.target.checked)}
                />
                <div style={grillaFormulario}>
                    <Field label="Apertura" htmlFor="turnero-apertura" required>
                        <Input
                            id="turnero-apertura"
                            type="time"
                            value={formulario.apertura}
                            iconStart="clock"
                            onChange={(evento) => actualizar("apertura", evento.target.value)}
                        />
                    </Field>
                    <Field label="Cierre" htmlFor="turnero-cierre" required>
                        <Input
                            id="turnero-cierre"
                            type="time"
                            value={formulario.cierre}
                            iconStart="clock"
                            onChange={(evento) => actualizar("cierre", evento.target.value)}
                        />
                    </Field>
                    <Field label="Cupo simultáneo" htmlFor="turnero-cupo" hint="Un camión por dársena" required>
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
                    <Field
                        label="Dársenas"
                        htmlFor="turnero-darsenas"
                        hint="Números separados por coma"
                        required
                    >
                        <Input
                            id="turnero-darsenas"
                            value={formulario.darsenas}
                            iconStart="settings"
                            onChange={(evento) => actualizar("darsenas", evento.target.value)}
                        />
                    </Field>
                </div>
                {diaGuardado ? null : (
                    <Alert tone="info" title="Día sin configuración previa">
                        Al guardar se crea la configuración de esta fecha con los valores actuales.
                    </Alert>
                )}
                <Button type="submit" variant="secondary" iconStart="check" fullWidth>
                    Guardar configuración
                </Button>
            </form>
        </Card>
    );
}
