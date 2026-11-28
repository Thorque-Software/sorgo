type EstadoViaje = "planificado" | "en_curso" | "finalizado" | "cancelado";
type EstadoDestino = "pendiente" | "en_camino" | "llegado" | "completado";

type Parada = { lat: number; lon: number; nombre: string };
type DestinoConEstado = Parada & { id: number; estado: EstadoDestino };

export type Paso =
    | { tipo: "salir" }
    | { tipo: "llegar"; destino: { id: number; nombre: string } }
    | { tipo: "completar"; destino: { id: number; nombre: string } };

// La clave viaja ida y vuelta con el front: si el camionero toca dos veces
// el botón con mala señal, el segundo pedido trae una clave vieja y no
// avanza el viaje un paso de más.
export const clavePaso = (paso: Paso): string => (paso.tipo === "salir" ? "salir" : `${paso.tipo}:${paso.destino.id}`);

const primeraParadaAbierta = (destinos: DestinoConEstado[]) => destinos.findIndex((d) => d.estado !== "completado");

export function siguientePaso(estadoViaje: EstadoViaje, destinos: DestinoConEstado[]): Paso | null {
    if (estadoViaje === "planificado") return { tipo: "salir" };
    if (estadoViaje !== "en_curso") return null;

    const indice = primeraParadaAbierta(destinos);
    if (indice === -1) return null;

    const { id, nombre, estado } = destinos[indice];
    return { tipo: estado === "llegado" ? "completar" : "llegar", destino: { id, nombre } };
}

// Sin GPS, la mejor posición conocida del camión es la última parada que
// cerró (o el origen). Si está parado en un destino, la ruta sale de ahí.
export function recorridoPendiente<D extends DestinoConEstado>(origen: Parada, destinos: D[]) {
    const indice = primeraParadaAbierta(destinos);
    if (indice === -1) return null;

    if (destinos[indice].estado === "llegado") {
        const partida: Parada = destinos[indice];
        return { partida, porRecorrer: destinos.slice(indice + 1) };
    }

    const partida: Parada = indice === 0 ? origen : destinos[indice - 1];
    return { partida, porRecorrer: destinos.slice(indice) };
}
