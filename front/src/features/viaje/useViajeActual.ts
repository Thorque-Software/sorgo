import { useCallback, useEffect, useState } from "react";
import { ApiError } from "../../api/client";
import type { ViajeActual } from "../../api/viajes";

type EstadoViaje =
    | { tipo: "cargando" }
    | { tipo: "sin-viaje"; mensaje: string }
    | { tipo: "error"; mensaje: string }
    | { tipo: "listo"; viaje: ViajeActual };

// 404 no es una falla: es un camionero sin viaje asignado, y la pantalla lo
// muestra distinto de un error de red o de ruteo.
function estadoDeError(error: unknown): EstadoViaje {
    if (error instanceof ApiError && error.status === 404) return { tipo: "sin-viaje", mensaje: error.message };
    return { tipo: "error", mensaje: error instanceof Error ? error.message : "No pudimos cargar tu viaje" };
}

export function useViajeActual(fetchViaje: () => Promise<{ data: ViajeActual }>) {
    const [estado, setEstado] = useState<EstadoViaje>({ tipo: "cargando" });

    const cargar = useCallback(() => {
        fetchViaje()
            .then(({ data }) => setEstado({ tipo: "listo", viaje: data }))
            .catch((error: unknown) => setEstado(estadoDeError(error)));
    }, [fetchViaje]);

    useEffect(cargar, [cargar]);

    const recargar = () => {
        setEstado({ tipo: "cargando" });
        cargar();
    };

    // `refrescar` no pasa por "cargando": después de marcar un paso, la
    // pantalla se actualiza sin parpadear.
    return { estado, recargar, refrescar: cargar };
}
