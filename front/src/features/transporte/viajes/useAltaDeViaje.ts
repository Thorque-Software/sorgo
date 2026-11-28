import { useState } from "react";
import type { Grano, NuevoViaje } from "../../../api/transporte";

export type FormularioViaje = {
    chofer: string;
    vehiculo: string;
    origen: string;
    destinos: number[];
    salida: string;
    ctg: string;
    grano: Grano;
};

const VACIO: FormularioViaje = { chofer: "", vehiculo: "", origen: "", destinos: [], salida: "", ctg: "", grano: "Sorgo" };

// Lo que falta para poder cargar, en palabras: el botón dice qué completar
// en vez de quedar gris sin explicación.
export function faltantes(f: FormularioViaje): string[] {
    const faltan: string[] = [];
    if (!f.chofer) faltan.push("el camionero");
    if (!f.vehiculo) faltan.push("el camión");
    if (!f.origen) faltan.push("el origen");
    if (f.destinos.length === 0) faltan.push("al menos un destino");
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
    destinos: f.destinos,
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

    const sumarDestino = (silo: number) => cambiar("destinos", [...formulario.destinos, silo]);
    const quitarDestino = (silo: number) => cambiar("destinos", formulario.destinos.filter((d) => d !== silo));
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

    return { formulario, cambiar, sumarDestino, quitarDestino, subirDestino, enviar, enviando, error };
}
