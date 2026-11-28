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

type DatoDeAccion = EstadoTurnero | { estado: EstadoTurnero; turno: Turno };

const tieneTurno = (dato: DatoDeAccion): dato is { estado: EstadoTurnero; turno: Turno } => "turno" in dato;

// El estado del turnero vive en el back: todas las porterías y los
// camioneros ven los mismos turnos. Cada acción devuelve el estado nuevo y
// la pantalla lo reemplaza entero, sin recalcular nada acá.
export function TurneroProvider({ children }: { children: ReactNode }) {
    const { estado: carga, recargar } = useRecurso(getEstadoTurnero);
    const [actualizado, setActualizado] = useState<EstadoTurnero | null>(null);
    const [feedback, setFeedback] = useState<FeedbackTurnero>(null);
    const [ultimoTurnoId, setUltimoTurnoId] = useState<string | null>(null);

    // Devuelve el dato de la respuesta (el ingreso trae el detalle del viaje)
    // o null si el pedido falló; el mensaje va al feedback de la pantalla.
    const aplicar = useCallback(
        <T extends DatoDeAccion,>(pedido: Promise<{ message?: string; data: T }>): Promise<T | null> =>
            pedido
                .then(({ message, data }) => {
                    const dato: DatoDeAccion = data;
                    if (tieneTurno(dato)) {
                        setActualizado(dato.estado);
                        setUltimoTurnoId(dato.turno.turnoId);
                    } else {
                        setActualizado(dato);
                    }
                    setFeedback({ tono: "success", mensaje: message ?? "Listo." });
                    return data;
                })
                .catch((error: unknown) => {
                    setFeedback({ tono: "error", mensaje: error instanceof Error ? error.message : "No se pudo hacer. Probá de nuevo." });
                    return null;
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
                asignar: ({ siloId: _silo, ...viaje }) => {
                    void aplicar(asignarTurnoManual(viaje));
                },
                reprogramar: (turnoId, minutos = 60) => {
                    void aplicar(reprogramarTurno(turnoId, minutos));
                },
                validar: (identificador) => aplicar(validarIngresoTurno(identificador)),
                configurarDia: (fecha, cambios) => {
                    void aplicar(configurarDiaTurnero(fecha, cambios));
                }
            },
        [estado, feedback, ultimoTurnoId, aplicar]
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
