import { useState } from "react";
import { ApiError } from "../../api/client";
import type { ResultadoAvance } from "../../api/viajes";

type Notificar = (tono: "success" | "warning" | "error", mensaje: string) => void;

type Dependencias = {
    avanzar: (paso: string) => Promise<{ message: string; data: ResultadoAvance }>;
    notificar: Notificar;
    alTerminar: () => void;
};

// 409 quiere decir que el viaje ya avanzó desde otro toque o pestaña: no es
// un error del camionero, se recarga para mostrarle dónde está.
export function useAvanzarViaje({ avanzar, notificar, alTerminar }: Dependencias) {
    const [enviando, setEnviando] = useState(false);

    const ejecutar = (paso: string) => {
        setEnviando(true);
        avanzar(paso)
            .then(({ message }) => notificar("success", message))
            .catch((error: unknown) => {
                const yaAvanzo = error instanceof ApiError && error.status === 409;
                notificar(yaAvanzo ? "warning" : "error", error instanceof Error ? error.message : "No pudimos guardar lo que marcaste. Probá de nuevo.");
            })
            .finally(() => {
                setEnviando(false);
                alTerminar();
            });
    };

    return { ejecutar, enviando };
}
