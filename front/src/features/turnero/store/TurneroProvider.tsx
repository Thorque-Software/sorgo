import { useEffect, useMemo, useReducer } from "react";
import type { ReactNode } from "react";
import {
    asignarTurno,
    confirmarIngreso,
    guardarConfiguracionDia,
    reprogramarPorClima
} from "../engine/turneroEngine";
import type { Asignacion, EstadoTurnero, ResultadoTurnero, Turno } from "../engine/types";
import type { AccionTurnero, FeedbackTurnero, TurneroContexto } from "./TurneroContext";
import { TurneroContext } from "./TurneroContext";
import { crearEstadoInicial, crearRepositorioEnMemoria } from "./inMemoryRepository";
import type { TurneroRepositorio } from "./inMemoryRepository";

type EstadoProvider = {
    estado: EstadoTurnero;
    feedback: FeedbackTurnero;
    ultimoTurnoId: string | null;
};

type ResultadoAccion = ResultadoTurnero<Asignacion> | ResultadoTurnero<EstadoTurnero>;

function ejecutar(estado: EstadoTurnero, accion: AccionTurnero): ResultadoAccion {
    switch (accion.tipo) {
        case "asignar":
            return asignarTurno(estado, accion.viaje);
        case "reprogramar":
            return reprogramarPorClima(estado, accion.turnoId, accion.minutos);
        case "validar":
            return confirmarIngreso(estado, accion.identificador);
        case "configurarDia":
            return guardarConfiguracionDia(estado, accion.fecha, accion.cambios);
    }
}

function mensajeExito(accion: AccionTurnero, turno: Turno): string {
    switch (accion.tipo) {
        case "asignar":
            return `Turno del ${turno.fecha} a las ${turno.slotInicio} asignado en dársena ${turno.darsena}.`;
        case "reprogramar":
            return `Reprogramado por lluvia: nuevo turno ${turno.fecha} ${turno.slotInicio}, dársena ${turno.darsena}. QR actualizado.`;
        case "validar":
            return `Pase de ${turno.patente} validado. Ingreso confirmado en dársena ${turno.darsena}.`;
        case "configurarDia":
            return `Configuración del ${accion.fecha} actualizada.`;
    }
}

function reducer(estadoActual: EstadoProvider, accion: AccionTurnero): EstadoProvider {
    const resultado = ejecutar(estadoActual.estado, accion);
    if (!resultado.ok) {
        return { ...estadoActual, feedback: { tono: "error", mensaje: resultado.mensaje } };
    }

    if ("configuracion" in resultado.valor) {
        const fecha = accion.tipo === "configurarDia" ? accion.fecha : "";
        return {
            estado: resultado.valor,
            feedback: { tono: "success", mensaje: `Configuración del ${fecha} actualizada.` },
            ultimoTurnoId: estadoActual.ultimoTurnoId
        };
    }

    return {
        estado: resultado.valor.estado,
        feedback: { tono: "success", mensaje: mensajeExito(accion, resultado.valor.turno) },
        ultimoTurnoId: resultado.valor.turno.turnoId
    };
}

export function TurneroProvider({ children }: { children: ReactNode }) {
    const repositorio = useMemo(() => crearRepositorioEnMemoria(crearEstadoInicial()), []);
    const [estadoProvider, dispatch] = useReducer(
        reducer,
        repositorio,
        (repositorioInicial: TurneroRepositorio): EstadoProvider => ({
            estado: repositorioInicial.cargar(),
            feedback: null,
            ultimoTurnoId: null
        })
    );

    useEffect(() => {
        repositorio.guardar(estadoProvider.estado);
    }, [estadoProvider.estado, repositorio]);

    const valor = useMemo<TurneroContexto>(
        () => ({
            estado: estadoProvider.estado,
            feedback: estadoProvider.feedback,
            ultimoTurnoId: estadoProvider.ultimoTurnoId,
            asignar: (viaje) => dispatch({ tipo: "asignar", viaje }),
            reprogramar: (turnoId, minutos = 60) => dispatch({ tipo: "reprogramar", turnoId, minutos }),
            validar: (identificador) => dispatch({ tipo: "validar", identificador }),
            configurarDia: (fecha, cambios) => dispatch({ tipo: "configurarDia", fecha, cambios })
        }),
        [estadoProvider.estado, estadoProvider.feedback, estadoProvider.ultimoTurnoId]
    );

    return <TurneroContext.Provider value={valor}>{children}</TurneroContext.Provider>;
}
