import { api } from "./client";
import type { ViajeResumen } from "./viajes";
import type { DocumentBatchDetail } from "./documents";
import type { SemaforoLegajo } from "./transporte";

// Contrato de `/choferes` (back/src/modules/chofer). El estado no se guarda:
// es lo que los viajes del camionero dicen de él.
export type EstadoChofer = "en_viaje" | "disponible" | "sin_viajes";

export type ConteoDeViajes = {
    total: number;
    enCurso: number;
    planificados: number;
};

export type ChoferResumen = {
    id: number;
    nombre: string;
    apellido: string;
    dni: string;
    cuit: string;
    email: string;
    username: string;
    estado: EstadoChofer;
    conteo: ConteoDeViajes;
    // Semáforo del último legajo leído por OCR.
    legajo: SemaforoLegajo;
};

export type ChoferDetalle = ChoferResumen & {
    viajes: ViajeResumen[];
};

export type NuevoChofer = {
    nombre: string;
    apellido: string;
    dni: string;
    cuit: string;
    email: string;
    // Contraseña inicial: la que usa el camionero para entrar la primera vez.
    password: string;
};

export type CampoDeFicha = "nombre" | "apellido" | "dni" | "cuit";

// El legajo del camionero cruzado con su ficha (`GET /choferes/:id/legajo`).
export type LegajoDelChofer = {
    legajo: DocumentBatchDetail | null;
    cruce: { campo: CampoDeFicha; etiqueta: string; ficha: string; leido: string | null; coincide: boolean | null }[];
    licencia: { numero: string | null; clase: string | null; vencimiento: string | null; vencida: boolean } | null;
};

export const getChoferes = (): Promise<{ success: true; data: ChoferResumen[] }> => api.get("/choferes");

export const getChofer = (id: number): Promise<{ success: true; data: ChoferDetalle }> => api.get(`/choferes/${id}`);

export const crearChofer = (body: NuevoChofer): Promise<{ success: true; message: string; data: ChoferResumen }> =>
    api.post("/choferes", body);

export const getLegajo = (id: number): Promise<{ data: LegajoDelChofer }> => api.get(`/choferes/${id}/legajo`);

export const validarLegajo = (id: number): Promise<{ message: string; data: LegajoDelChofer }> => api.post(`/choferes/${id}/legajo/validar`);

export const aplicarDelLegajo = (id: number, campos: CampoDeFicha[]): Promise<{ message: string; data: LegajoDelChofer }> =>
    api.post(`/choferes/${id}/legajo/aplicar`, { campos });
