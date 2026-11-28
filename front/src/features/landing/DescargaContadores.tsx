import { useEffect, useRef, useState } from "react";
import { ahorroDelPaso } from "./guion";
import type { PasoGuion } from "./guion";
import { costoDeHorasParado, formatearHorasYMinutos, formatearPesos } from "./pitch";

const DURACION_CUENTA_MS = 1100;

/** Sube (o baja) hasta el objetivo como el visor de la balanza: rápido al principio, se clava al final. */
function useValorAnimado(objetivo: number, inmediato: boolean): number {
    const [mostrado, setMostrado] = useState(objetivo);
    const mostradoRef = useRef(objetivo);

    useEffect(() => {
        if (inmediato) {
            mostradoRef.current = objetivo;
            return;
        }
        const desde = mostradoRef.current;
        const inicio = performance.now();
        let id = 0;
        const cuadro = (ahora: number) => {
            const avance = Math.min(1, (ahora - inicio) / DURACION_CUENTA_MS);
            const valor = desde + (objetivo - desde) * (1 - Math.pow(1 - avance, 3));
            mostradoRef.current = valor;
            setMostrado(valor);
            if (avance < 1) id = requestAnimationFrame(cuadro);
        };
        id = requestAnimationFrame(cuadro);
        return () => cancelAnimationFrame(id);
    }, [objetivo, inmediato]);

    return inmediato ? objetivo : mostrado;
}

type Props = { paso: PasoGuion; inmediato: boolean };

export function DescargaContadores({ paso, inmediato }: Props) {
    const ahorro = ahorroDelPaso(paso);
    const horas = useValorAnimado(paso.horasParado, inmediato);
    const costo = useValorAnimado(costoDeHorasParado(paso.horasParado), inmediato);
    const ahorroMostrado = useValorAnimado(ahorro ?? 0, inmediato);
    const tono = paso.acto === "intro" || paso.acto === "hoy" ? "hoy" : "sorgo";

    return (
        <dl className="descarga-contadores" data-tono={tono} aria-label="Tiempo y costo del camión parado">
            <div>
                <dt>Horas paradas</dt>
                <dd>{formatearHorasYMinutos(horas)}</dd>
            </div>
            <div>
                <dt>Costo del tiempo parado</dt>
                <dd>{formatearPesos(costo)}</dd>
            </div>
            {ahorro === null ? null : (
                <div className="descarga-contadores__ahorro">
                    <dt>Ahorro contra hoy</dt>
                    <dd>{formatearPesos(ahorroMostrado)}</dd>
                </div>
            )}
        </dl>
    );
}
