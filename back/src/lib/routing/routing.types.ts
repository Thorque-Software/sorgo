export type Coordenada = { lat: number; lon: number };

export type Tramo = {
    distanciaMetros: number;
    duracionSegundos: number;
    demoraTransitoSegundos: number;
    llegada: Date;
};

// `tramos[i]` es el camino de la parada i a la i+1, en el mismo orden en que
// llegaron los puntos. `geometria` va en [lat, lon], el orden que usa el mapa.
export type RutaCalculada = {
    fuente: "tomtom" | "osrm";
    distanciaMetros: number;
    duracionSegundos: number;
    demoraTransitoSegundos: number;
    llegada: Date;
    geometria: [number, number][];
    tramos: Tramo[];
};

export type Ruteador = {
    calcularRuta: (puntos: Coordenada[], salida: Date) => Promise<RutaCalculada>;
};
