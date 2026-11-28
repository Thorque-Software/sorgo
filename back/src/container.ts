import { db } from "./db/client";
import { env } from "./env";
import { createUserModule } from "./modules/user";
import { createViajeModule } from "./modules/viaje";
import { createTomTomRuteador } from "./lib/routing/tomtom";
import { createOsrmRuteador } from "./lib/routing/osrm";
import { createTransitoRoutes } from "./lib/transito/transito.routes";

// Semi cargado típico: hay que confirmar los valores legales y, más
// adelante, tomarlos del vehículo de cada viaje.
const CAMION_POR_DEFECTO = { pesoKg: 45000, altoMetros: 4.1 };

const createRuteador = () =>
    env.TOMTOM_API_KEY
        ? createTomTomRuteador({ apiKey: env.TOMTOM_API_KEY, vehiculo: CAMION_POR_DEFECTO })
        : createOsrmRuteador();

export function createContainer() {
    const user = createUserModule({ db });
    const viaje = createViajeModule({ db, ruteador: createRuteador() });
    const transito = createTransitoRoutes({ apiKey: env.TOMTOM_API_KEY });

    return { user, viaje, transito };
}

export type Container = ReturnType<typeof createContainer>;

export const container = createContainer();
