import { useEffect, useState } from "react";
import type { Corredor } from "./motor";

type EstadoCorredores =
    | { tipo: "esperando" }
    | { tipo: "cargando" }
    | { tipo: "listo"; corredores: Corredor[] }
    | { tipo: "error"; mensaje: string };

// Se piden recién la primera vez que se prende la simulación: la mayoría de
// las veces el camionero abre el mapa sin simular nada.
export function useCorredores(fetchCorredores: () => Promise<{ data: Corredor[] }>, activa: boolean) {
    const [estado, setEstado] = useState<EstadoCorredores>({ tipo: "esperando" });
    const pedir = activa && estado.tipo === "esperando";

    useEffect(() => {
        if (!pedir) return;
        let vigente = true;
        fetchCorredores()
            .then(({ data }) => vigente && setEstado({ tipo: "listo", corredores: data }))
            .catch((error: unknown) =>
                vigente && setEstado({ tipo: "error", mensaje: error instanceof Error ? error.message : "No pudimos armar la simulación" })
            );
        return () => {
            vigente = false;
        };
    }, [pedir, fetchCorredores]);

    return pedir ? { tipo: "cargando" as const } : estado;
}
