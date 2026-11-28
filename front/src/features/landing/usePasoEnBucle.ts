import { useEffect, useState, type RefObject } from "react";
import { useCoincide, useEnPantalla, usePestanaVisible } from "./useVisibilidad";

const SIN_MOVIMIENTO = "(prefers-reduced-motion: reduce)";

/** Avanza por los pasos en bucle mientras el elemento se ve; con movimiento reducido se queda en pasoQuieto. */
export function usePasoEnBucle(duracionesMs: readonly number[], elemento: RefObject<Element | null>, pasoQuieto: number) {
    const [paso, setPaso] = useState(0);
    const reducido = useCoincide(SIN_MOVIMIENTO);
    const enPantalla = useEnPantalla(elemento);
    const pestanaVisible = usePestanaVisible();
    const corre = enPantalla && pestanaVisible && !reducido;

    useEffect(() => {
        if (!corre) return;
        const id = window.setTimeout(() => setPaso((actual) => (actual + 1) % duracionesMs.length), duracionesMs[paso]);
        return () => window.clearTimeout(id);
    }, [corre, paso, duracionesMs]);

    return reducido ? pasoQuieto : paso;
}
