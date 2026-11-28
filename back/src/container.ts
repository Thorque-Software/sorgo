import { db } from "./db/client";
import { env } from "./env";
import { createOcrReaderFromEnv } from "./lib/ocr";
import { createLocalDocumentStorage } from "./lib/storage/local";
import { createDocumentsModule } from "./modules/documents";
import { createUserModule } from "./modules/user";
import { createViajeModule } from "./modules/viaje";
import { createChoferModule } from "./modules/chofer";
import { createTurneroModule } from "./modules/turnero";
import { createTransporteModule, createVerificadorDeEntidades } from "./modules/transporte";
import { createTomTomRuteador } from "./lib/routing/tomtom";
import { createOsrmRuteador } from "./lib/routing/osrm";
import { createTransitoRoutes } from "./lib/transito/transito.routes";
import { createSimulacionRoutes } from "./lib/simulacion/simulacion.routes";

// Semi cargado típico: hay que confirmar los valores legales y, más
// adelante, tomarlos del vehículo de cada viaje.
const CAMION_POR_DEFECTO = { pesoKg: 45000, altoMetros: 4.1 };

const createRuteador = () =>
    env.TOMTOM_API_KEY
        ? createTomTomRuteador({ apiKey: env.TOMTOM_API_KEY, vehiculo: CAMION_POR_DEFECTO })
        : createOsrmRuteador();

export function createContainer() {
    const user = createUserModule({ db });
    const documents = createDocumentsModule({
        db,
        reader: createOcrReaderFromEnv(),
        storage: createLocalDocumentStorage({
            baseDir: env.DOCUMENTS_DIR
        }),
        entidades: createVerificadorDeEntidades({ db })
    });
    const ruteador = createRuteador();
    const turnero = createTurneroModule({ db });
    const viaje = createViajeModule({ db, ruteador, turnero: turnero.service, documentos: documents.service });
    const chofer = createChoferModule({ db, usuarios: user.service, viaje: viaje.service, documentos: documents.service });
    const transporte = createTransporteModule({ db, choferes: chofer.service, viajes: viaje.service });
    const transito = createTransitoRoutes({ apiKey: env.TOMTOM_API_KEY });
    const simulacion = createSimulacionRoutes({ ruteador });

    return { user, documents, turnero, viaje, chofer, transporte, transito, simulacion };
}

export type Container = ReturnType<typeof createContainer>;

export const container = createContainer();
