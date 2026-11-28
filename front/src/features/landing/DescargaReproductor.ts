import { useEffect, useMemo, useReducer, useRef } from "react";
import { crearReductor, estadoInicial } from "./guionReproductor";
import type { TiemposPaso } from "./guionReproductor";

const INTERVALO_TIC_MS = 200;
// Una pestaña congelada o un breakpoint no tienen que saltear pasos de golpe al volver.
const TIC_MAXIMO_S = 0.5;

type Opciones = {
    pasos: readonly TiemposPaso[];
    indiceInicial: number;
    reproducirAlInicio: boolean;
    /** false mientras la escena no se ve o la pestaña está oculta: el reloj no corre. */
    activo: boolean;
    escenaLista: boolean;
};

export function useReproductorGuion({ pasos, indiceInicial, reproducirAlInicio, activo, escenaLista }: Opciones) {
    const reducir = useMemo(() => crearReductor(pasos), [pasos]);
    const [estado, despachar] = useReducer(reducir, undefined, () => estadoInicial(indiceInicial, reproducirAlInicio));
    const escenaListaRef = useRef(escenaLista);
    useEffect(() => {
        escenaListaRef.current = escenaLista;
    }, [escenaLista]);
    const corre = activo && estado.reproduciendo;

    useEffect(() => {
        if (!corre) return;
        let anterior = performance.now();
        const id = window.setInterval(() => {
            const ahora = performance.now();
            const segundos = Math.min(TIC_MAXIMO_S, (ahora - anterior) / 1000);
            anterior = ahora;
            despachar({ tipo: "tic", segundos, escenaLista: escenaListaRef.current });
        }, INTERVALO_TIC_MS);
        return () => window.clearInterval(id);
    }, [corre]);

    return [estado, despachar] as const;
}
