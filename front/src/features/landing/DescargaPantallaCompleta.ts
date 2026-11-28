import { useCallback, useEffect, useState } from "react";
import type { RefObject } from "react";

type Modo = "no" | "api" | "fija";

/** Pantalla completa del escenario con la Fullscreen API; sin ella, el escenario cubre la ventana y bloquea el scroll. */
export function usePantallaCompleta(escenario: RefObject<HTMLElement | null>, devolverFoco: () => void) {
    const [modo, setModo] = useState<Modo>("no");

    useEffect(() => {
        const alCambiar = () => setModo((actual) => (document.fullscreenElement === escenario.current ? "api" : actual === "api" ? "no" : actual));
        document.addEventListener("fullscreenchange", alCambiar);
        return () => document.removeEventListener("fullscreenchange", alCambiar);
    }, [escenario]);

    useEffect(() => {
        const elemento = escenario.current;
        if (modo !== "fija" || !elemento) return;
        // La capa superior del popover escapa de los transform y z-index de la página, que encierran a un position: fixed.
        const capaSuperior = typeof elemento.showPopover === "function";
        if (capaSuperior) {
            elemento.setAttribute("popover", "manual");
            elemento.showPopover();
        }
        const raiz = document.documentElement;
        const desborde = raiz.style.overflow;
        raiz.style.overflow = "hidden";
        const alTeclear = (evento: KeyboardEvent) => {
            if (evento.key === "Escape") setModo("no");
        };
        document.addEventListener("keydown", alTeclear);
        return () => {
            if (capaSuperior) {
                elemento.hidePopover();
                elemento.removeAttribute("popover");
            }
            raiz.style.overflow = desborde;
            document.removeEventListener("keydown", alTeclear);
            devolverFoco();
        };
    }, [modo, devolverFoco, escenario]);

    const alternar = useCallback(() => {
        const elemento = escenario.current;
        if (!elemento) return;
        if (document.fullscreenElement) {
            void document.exitFullscreen();
            return;
        }
        if (modo === "fija") {
            setModo("no");
            return;
        }
        if (typeof elemento.requestFullscreen !== "function") {
            setModo("fija");
            return;
        }
        // Safari en iPhone rechaza la promesa aunque la función exista: cae al modo fijo.
        elemento.requestFullscreen().catch(() => setModo("fija"));
    }, [escenario, modo]);

    return { activa: modo !== "no", fija: modo === "fija", alternar };
}
