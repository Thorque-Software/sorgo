import { api } from "./client";
import type { Corredor } from "../features/viaje/simulacion/motor";

// Rutas de camión desde los polos de acopio a los puertos
// (back/src/lib/simulacion/simulacion.routes.ts). Sólo para la simulación.
export const getCorredores = (): Promise<{ success: true; data: Corredor[] }> => api.get("/simulacion/corredores");
