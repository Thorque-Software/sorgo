import { useCallback, useEffect, useState } from "react";
import type { CampoDeFicha, LegajoDelChofer } from "../../../api/choferes";
import { useRecurso } from "../../../lib/useRecurso";

type Dependencias = {
    pedir: () => Promise<{ data: LegajoDelChofer }>;
    subir: (archivos: File[]) => Promise<unknown>;
    validar: () => Promise<{ message: string; data: LegajoDelChofer }>;
    aplicar: (campos: CampoDeFicha[]) => Promise<{ message: string; data: LegajoDelChofer }>;
    notificar: (tono: "success" | "error", mensaje: string) => void;
};

// El OCR corre en segundo plano en el back: mientras el legajo está en cola
// o leyéndose, se vuelve a preguntar cada pocos segundos hasta que termine.
const CADA_MS = 3000;

export function useLegajo({ pedir, subir, validar, aplicar, notificar }: Dependencias) {
    const { estado, refrescar } = useRecurso(pedir);
    const [actualizado, setActualizado] = useState<LegajoDelChofer | null>(null);
    const [ocupado, setOcupado] = useState(false);

    const dato = actualizado ?? (estado.tipo === "listo" ? estado.dato : null);
    const leyendo = dato?.legajo?.status === "queue" || dato?.legajo?.status === "processing";

    useEffect(() => {
        if (!leyendo) return;
        const intervalo = window.setInterval(() => {
            setActualizado(null);
            refrescar();
        }, CADA_MS);
        return () => window.clearInterval(intervalo);
    }, [leyendo, refrescar]);

    const correr = useCallback(
        (accion: () => Promise<{ message?: string; data?: LegajoDelChofer } | unknown>, mensajeOk: string) => {
            setOcupado(true);
            accion()
                .then((respuesta) => {
                    const conDatos = respuesta as { message?: string; data?: LegajoDelChofer };
                    if (conDatos?.data) setActualizado(conDatos.data);
                    else {
                        setActualizado(null);
                        refrescar();
                    }
                    notificar("success", conDatos?.message ?? mensajeOk);
                })
                .catch((error: unknown) => notificar("error", error instanceof Error ? error.message : "No se pudo completar"))
                .finally(() => setOcupado(false));
        },
        [notificar, refrescar]
    );

    return {
        estado,
        dato,
        leyendo,
        ocupado,
        subir: (archivos: File[]) => correr(() => subir(archivos), "Recibimos los documentos. Los estamos leyendo."),
        validar: () => correr(validar, "Legajo cruzado con la ficha"),
        aplicar: (campos: CampoDeFicha[]) => correr(() => aplicar(campos), "Ficha actualizada")
    };
}
