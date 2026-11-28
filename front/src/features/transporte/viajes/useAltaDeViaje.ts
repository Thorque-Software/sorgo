import { useState } from "react";
import type { Grano, NuevoViaje } from "../../../api/transporte";

// Un semi no lleva más que esto: el back rechaza cargas mayores.
export const CARGA_MAXIMA_KG = 60_000;

export type DestinoDelFormulario = { silo: number; kg: string };

export type FormularioViaje = {
    chofer: string;
    vehiculo: string;
    origen: string;
    destinos: DestinoDelFormulario[];
    salida: string;
    ctg: string;
    grano: Grano;
};

const VACIO: FormularioViaje = { chofer: "", vehiculo: "", origen: "", destinos: [], salida: "", ctg: "", grano: "Sorgo" };

export const cargaTotal = (destinos: DestinoDelFormulario[]) => destinos.reduce((total, d) => total + (Number(d.kg) || 0), 0);

// Lo que falta para poder cargar, en palabras: el botón dice qué completar
// en vez de quedar gris sin explicación.
export function faltantes(f: FormularioViaje): string[] {
    const faltan: string[] = [];
    if (!f.chofer) faltan.push("el camionero");
    if (!f.vehiculo) faltan.push("el camión");
    if (!f.origen) faltan.push("el origen");
    if (f.destinos.length === 0) faltan.push("al menos un destino");
    if (f.destinos.some((d) => !(Number(d.kg) > 0))) faltan.push("los kilos de cada destino");
    if (cargaTotal(f.destinos) > CARGA_MAXIMA_KG) faltan.push(`una carga total de hasta ${CARGA_MAXIMA_KG.toLocaleString("es-AR")} kg`);
    if (!f.salida) faltan.push("la salida");
    if (!/^\d{11}$/.test(f.ctg)) faltan.push("el CTG de 11 dígitos");
    return faltan;
}

// `datetime-local` no trae zona: se interpreta en la hora del navegador y
// viaja al back como instante UTC.
const aViaje = (f: FormularioViaje): NuevoViaje => ({
    chofer: Number(f.chofer),
    vehiculo: Number(f.vehiculo),
    origen: f.origen,
    destinos: f.destinos.map(({ silo, kg }) => ({ silo, kg: Number(kg) })),
    salidaPrevista: new Date(f.salida).toISOString(),
    ctg: f.ctg,
    grano: f.grano
});

type Dependencias = {
    crear: (viaje: NuevoViaje) => Promise<{ message: string }>;
    alCrear: (mensaje: string) => void;
};

export function useAltaDeViaje({ crear, alCrear }: Dependencias) {
    const [formulario, setFormulario] = useState<FormularioViaje>(VACIO);
    const [enviando, setEnviando] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const cambiar = <K extends keyof FormularioViaje>(clave: K, valor: FormularioViaje[K]) =>
        setFormulario((actual) => ({ ...actual, [clave]: valor }));

    // Un destino nuevo arranca con lo que falta para llegar a una carga típica
    // de 30.000 kg: casi siempre el transporte sólo confirma el número.
    const sumarDestino = (silo: number) => {
        const restante = Math.max(0, 30_000 - cargaTotal(formulario.destinos));
        cambiar("destinos", [...formulario.destinos, { silo, kg: restante > 0 ? String(restante) : "" }]);
    };
    const quitarDestino = (silo: number) => cambiar("destinos", formulario.destinos.filter((d) => d.silo !== silo));
    const cambiarKg = (silo: number, kg: string) =>
        cambiar("destinos", formulario.destinos.map((d) => (d.silo === silo ? { ...d, kg: kg.replace(/\D/g, "") } : d)));
    const subirDestino = (indice: number) => {
        if (indice === 0) return;
        const destinos = [...formulario.destinos];
        [destinos[indice - 1], destinos[indice]] = [destinos[indice], destinos[indice - 1]];
        cambiar("destinos", destinos);
    };

    const enviar = () => {
        setEnviando(true);
        setError(null);
        crear(aViaje(formulario))
            .then(({ message }) => alCrear(message))
            .catch((e: unknown) => setError(e instanceof Error ? e.message : "No pudimos cargar el viaje"))
            .finally(() => setEnviando(false));
    };

    return { formulario, cambiar, sumarDestino, quitarDestino, cambiarKg, subirDestino, enviar, enviando, error };
}
