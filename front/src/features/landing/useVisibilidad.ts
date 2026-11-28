import { useEffect, useState } from "react";
import type { RefObject } from "react";

export function useCoincide(consulta: string): boolean {
    const [coincide, setCoincide] = useState(() => window.matchMedia(consulta).matches);
    useEffect(() => {
        const medio = window.matchMedia(consulta);
        const actualizar = () => setCoincide(medio.matches);
        medio.addEventListener("change", actualizar);
        return () => medio.removeEventListener("change", actualizar);
    }, [consulta]);
    return coincide;
}

/** "una vez": se queda en true después de la primera entrada, para no desmontar la escena al seguir scrolleando. */
export function useEnPantalla(elemento: RefObject<Element | null>, margen = "0px", umbral = 0, unaVez = false): boolean {
    const [visible, setVisible] = useState(false);
    useEffect(() => {
        const nodo = elemento.current;
        if (!nodo) return;
        const observador = new IntersectionObserver(
            ([entrada]) => {
                setVisible(entrada.isIntersecting);
                if (unaVez && entrada.isIntersecting) observador.disconnect();
            },
            { rootMargin: margen, threshold: umbral }
        );
        observador.observe(nodo);
        return () => observador.disconnect();
    }, [elemento, margen, umbral, unaVez]);
    return visible;
}

export function usePestanaVisible(): boolean {
    const [visible, setVisible] = useState(() => document.visibilityState === "visible");
    useEffect(() => {
        const actualizar = () => setVisible(document.visibilityState === "visible");
        document.addEventListener("visibilitychange", actualizar);
        return () => document.removeEventListener("visibilitychange", actualizar);
    }, []);
    return visible;
}
