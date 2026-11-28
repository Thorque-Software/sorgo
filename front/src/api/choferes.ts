import { api } from "./client";
import type { ViajeResumen } from "./viajes";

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

export const getChoferes = (): Promise<{ success: true; data: ChoferResumen[] }> => api.get("/choferes");

export const getChofer = (id: number): Promise<{ success: true; data: ChoferDetalle }> => api.get(`/choferes/${id}`);

export const crearChofer = (body: NuevoChofer): Promise<{ success: true; message: string; data: ChoferResumen }> =>
    api.post("/choferes", body);
