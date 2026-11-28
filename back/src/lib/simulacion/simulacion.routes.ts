import express, { Request, Response } from "express";
import { Coordenada, Ruteador } from "../routing/routing.types";
import { ok } from "../http/responses";
import { conErrores } from "../http/conErrores";

type Corredor = { nombre: string; desde: Coordenada; hasta: Coordenada };

// Polos de acopio de la zona núcleo y las terminales a las que bajan. Son
// coordenadas aproximadas de las ciudades: alcanzan para que los camiones
// simulados circulen por las rutas reales que usa la cosecha.
const SAN_LORENZO = { lat: -32.7186, lon: -60.735 };
const TIMBUES = { lat: -32.6684, lon: -60.7891 };
const ROSARIO_SUR = { lat: -33.0239, lon: -60.6172 };

const CORREDORES: Corredor[] = [
    { nombre: "Pergamino → San Lorenzo", desde: { lat: -33.8895, lon: -60.5736 }, hasta: SAN_LORENZO },
    { nombre: "Venado Tuerto → Rosario sur", desde: { lat: -33.7456, lon: -61.9688 }, hasta: ROSARIO_SUR },
    { nombre: "Casilda → San Lorenzo", desde: { lat: -33.0442, lon: -61.1681 }, hasta: SAN_LORENZO },
    { nombre: "Marcos Juárez → Timbúes", desde: { lat: -32.6978, lon: -62.1067 }, hasta: TIMBUES },
    { nombre: "Cañada de Gómez → Timbúes", desde: { lat: -32.8165, lon: -61.3947 }, hasta: TIMBUES },
    { nombre: "Rafaela → Timbúes", desde: { lat: -31.2503, lon: -61.4867 }, hasta: TIMBUES },
    { nombre: "Villa Constitución → Rosario sur", desde: { lat: -33.2297, lon: -60.3297 }, hasta: ROSARIO_SUR },
    { nombre: "Arroyo Seco → San Lorenzo", desde: { lat: -33.1548, lon: -60.5085 }, hasta: SAN_LORENZO }
];

// Un punto cada ~250 m alcanza para que los camiones se muevan suave y la
// respuesta pese decenas de KB en vez de varios MB.
const SEPARACION_MINIMA_GRADOS = 0.0025;

function simplificar(geometria: [number, number][]): [number, number][] {
    const resultado: [number, number][] = [geometria[0]];
    for (const punto of geometria) {
        const [lat, lon] = resultado[resultado.length - 1];
        if (Math.abs(punto[0] - lat) + Math.abs(punto[1] - lon) >= SEPARACION_MINIMA_GRADOS) resultado.push(punto);
    }
    resultado.push(geometria[geometria.length - 1]);
    return resultado;
}

// Las rutas de los corredores no cambian: se calculan una vez por proceso y
// se sirven de memoria, así simular no gasta cupo de TomTom en cada pedido.
export function createSimulacionRoutes({ ruteador }: { ruteador: Ruteador }) {
    const router = express.Router();
    let corredoresCalculados: Promise<{ nombre: string; geometria: [number, number][] }[]> | null = null;

    const calcularCorredores = async () => {
        const resultado = [];
        for (const corredor of CORREDORES) {
            const ruta = await ruteador.calcularRuta([corredor.desde, corredor.hasta], new Date());
            resultado.push({ nombre: corredor.nombre, geometria: simplificar(ruta.geometria) });
        }
        return resultado;
    };

    const corredores = async (_req: Request, res: Response) => {
        corredoresCalculados ??= calcularCorredores().catch((error: unknown) => {
            corredoresCalculados = null;
            throw error;
        });
        ok(res, await corredoresCalculados);
    };

    router.get("/corredores", conErrores(corredores));

    return router;
}
