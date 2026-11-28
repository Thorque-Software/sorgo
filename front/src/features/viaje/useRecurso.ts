import { useCallback, useEffect, useState } from "react";
import { ApiError } from "../../api/client";

type EstadoRecurso<T> =
    | { tipo: "cargando" }
    | { tipo: "no-encontrado"; mensaje: string }
    | { tipo: "error"; mensaje: string }
    | { tipo: "listo"; dato: T };

// 404 no es una falla: es un viaje que no existe o que no es del camionero,
// y la pantalla lo muestra distinto de un error de red o de ruteo.
function estadoDeError<T>(error: unknown): EstadoRecurso<T> {
    if (error instanceof ApiError && error.status === 404) return { tipo: "no-encontrado", mensaje: error.message };
    return { tipo: "error", mensaje: error instanceof Error ? error.message : "No pudimos cargar los datos" };
}

export function useRecurso<T>(pedir: () => Promise<{ data: T }>) {
    const [estado, setEstado] = useState<EstadoRecurso<T>>({ tipo: "cargando" });

    const cargar = useCallback(() => {
        pedir()
            .then(({ data }) => setEstado({ tipo: "listo", dato: data }))
            .catch((error: unknown) => setEstado(estadoDeError<T>(error)));
    }, [pedir]);

    useEffect(cargar, [cargar]);

    const recargar = () => {
        setEstado({ tipo: "cargando" });
        cargar();
    };

    // `refrescar` no pasa por "cargando": después de marcar un paso, la
    // pantalla se actualiza sin parpadear.
    return { estado, recargar, refrescar: cargar };
}
