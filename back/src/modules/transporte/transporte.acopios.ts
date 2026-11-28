// Acopios de origen que se ofrecen al cargar un viaje. Todavía no hay tabla
// de acopios: alcanza una lista fija de la zona núcleo con coordenadas
// aproximadas para que TomTom rutee desde el lugar correcto.
export const ACOPIOS = [
    { id: "pergamino", nombre: "Acopio Pergamino", lat: -33.8895, lon: -60.5736 },
    { id: "casilda", nombre: "Acopio Casilda", lat: -33.0442, lon: -61.1681 },
    { id: "venado-tuerto", nombre: "Acopio Venado Tuerto", lat: -33.7456, lon: -61.9688 },
    { id: "marcos-juarez", nombre: "Acopio Marcos Juárez", lat: -32.6978, lon: -62.1067 },
    { id: "canada-de-gomez", nombre: "Acopio Cañada de Gómez", lat: -32.8165, lon: -61.3947 },
    { id: "rafaela", nombre: "Acopio Rafaela", lat: -31.2503, lon: -61.4867 },
    { id: "arroyo-seco", nombre: "Planta Arroyo Seco", lat: -33.1548, lon: -60.5085 }
] as const;

export type AcopioId = (typeof ACOPIOS)[number]["id"];
