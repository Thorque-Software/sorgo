import { useCallback, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Alert, Button, Skeleton } from "../../../design-system";
import {
    asignarTurnoManual,
    configurarDiaTurnero,
    getEstadoTurnero,
    reprogramarTurno,
    validarIngresoTurno
} from "../../../api/turnero";
import type { EstadoTurnero, Turno } from "../engine/types";
import { useRecurso } from "../../../lib/useRecurso";
import type { FeedbackTurnero, TurneroContexto } from "./TurneroContext";
import { TurneroContext } from "./TurneroContext";

type Respuesta = { message?: string; data: EstadoTurnero | { estado: EstadoTurnero; turno: Turno } };

// El estado del turnero vive en el back: todas las porterías y los
// camioneros ven los mismos turnos. Cada acción devuelve el estado nuevo y
// la pantalla lo reemplaza entero, sin recalcular nada acá.
export function TurneroProvider({ children }: { children: ReactNode }) {
    const { estado: carga, recargar } = useRecurso(getEstadoTurnero);
    const [actualizado, setActualizado] = useState<EstadoTurnero | null>(null);
    const [feedback, setFeedback] = useState<FeedbackTurnero>(null);
    const [ultimoTurnoId, setUltimoTurnoId] = useState<string | null>(null);

    const ejecutar = useCallback(
        (pedido: Promise<Respuesta>): Promise<boolean> =>
            pedido
                .then(({ message, data }) => {
                    const conTurno = "turno" in data;
                    setActualizado(conTurno ? data.estado : data);
                    if (conTurno) setUltimoTurnoId(data.turno.turnoId);
                    setFeedback({ tono: "success", mensaje: message ?? "Listo." });
                    return true;
                })
                .catch((error: unknown) => {
                    setFeedback({ tono: "error", mensaje: error instanceof Error ? error.message : "No se pudo completar" });
                    return false;
                }),
        []
    );

    const estado = actualizado ?? (carga.tipo === "listo" ? carga.dato : null);

    const valor = useMemo<TurneroContexto | null>(
        () =>
            estado && {
                estado,
                feedback,
                ultimoTurnoId,
                asignar: ({ siloId: _silo, ...viaje }) => ejecutar(asignarTurnoManual(viaje)),
                reprogramar: (turnoId, minutos = 60) => ejecutar(reprogramarTurno(turnoId, minutos)),
                validar: (identificador) => ejecutar(validarIngresoTurno(identificador)),
                configurarDia: (fecha, cambios) => ejecutar(configurarDiaTurnero(fecha, cambios))
            },
        [estado, feedback, ultimoTurnoId, ejecutar]
    );

    if (carga.tipo === "cargando") return <Skeleton height={320} radius="var(--radius-md)" />;
    if (!valor) {
        return (
            <>
                <Alert tone="error" title="No pudimos cargar el turnero">
                    {carga.tipo === "error" || carga.tipo === "no-encontrado" ? carga.mensaje : ""}
                </Alert>
                <Button onClick={recargar}>Probar de nuevo</Button>
            </>
        );
    }

    return <TurneroContext.Provider value={valor}>{children}</TurneroContext.Provider>;
}
