import { useEffect, useState } from "react";

// Una franja fina a media pantalla: la sección que la cruza es el tramo en el que está el lector.
const FRANJA_CENTRAL = "-45% 0px -54% 0px";

export function useTramoActual(ids: readonly string[]) {
    const [tramoActual, setTramoActual] = useState(ids[0]);

    useEffect(() => {
        // Se guardan todas las que cruzan la franja: al invertir el scroll sobre un borde, la anterior no vuelve a disparar.
        const visibles = new Set<string>();
        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting) visibles.add(entry.target.id);
                    else visibles.delete(entry.target.id);
                }
                const primera = ids.find((id) => visibles.has(id));
                if (primera) setTramoActual(primera);
            },
            { rootMargin: FRANJA_CENTRAL }
        );
        for (const id of ids) {
            const seccion = document.getElementById(id);
            if (seccion) observer.observe(seccion);
        }
        return () => observer.disconnect();
    }, [ids]);

    return tramoActual;
}
