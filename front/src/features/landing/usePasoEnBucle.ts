import { useEffect, useState, type RefObject } from "react";

const SIN_MOVIMIENTO = "(prefers-reduced-motion: reduce)";

function useMovimientoReducido() {
    const [reducido, setReducido] = useState(() => window.matchMedia(SIN_MOVIMIENTO).matches);
    useEffect(() => {
        const consulta = window.matchMedia(SIN_MOVIMIENTO);
        const actualizar = () => setReducido(consulta.matches);
        consulta.addEventListener("change", actualizar);
        return () => consulta.removeEventListener("change", actualizar);
    }, []);
    return reducido;
}

function useEnPantalla(elemento: RefObject<Element | null>) {
    const [enPantalla, setEnPantalla] = useState(false);
    useEffect(() => {
        const nodo = elemento.current;
        if (!nodo) return;
        const observer = new IntersectionObserver(([entrada]) => setEnPantalla(entrada.isIntersecting));
        observer.observe(nodo);
        return () => observer.disconnect();
    }, [elemento]);
    return enPantalla;
}

function usePestanaVisible() {
    const [visible, setVisible] = useState(() => document.visibilityState === "visible");
    useEffect(() => {
        const actualizar = () => setVisible(document.visibilityState === "visible");
        document.addEventListener("visibilitychange", actualizar);
        return () => document.removeEventListener("visibilitychange", actualizar);
    }, []);
    return visible;
}

/** Avanza por los pasos en bucle mientras el elemento se ve; con movimiento reducido se queda en pasoQuieto. */
export function usePasoEnBucle(duracionesMs: readonly number[], elemento: RefObject<Element | null>, pasoQuieto: number) {
    const [paso, setPaso] = useState(0);
    const reducido = useMovimientoReducido();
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
