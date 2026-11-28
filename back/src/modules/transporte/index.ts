import { Database } from "../../db/client";
import { createTransporteRepository } from "./transporte.repository";
import { createTransporteService, TransporteServiceDeps } from "./transporte.service";
import { createTransporteController } from "./transporte.controller";
import { createTransporteRoutes } from "./transporte.routes";

export type { TransporteService } from "./transporte.service";

export type TransporteModuleDeps = Omit<TransporteServiceDeps, "repository"> & { db: Database };

export function createTransporteModule({ db, choferes, viajes, documentos }: TransporteModuleDeps) {
    const repository = createTransporteRepository({ db });
    const service = createTransporteService({ db, repository, choferes, viajes, documentos });
    const controller = createTransporteController({ service });
    const router = createTransporteRoutes(controller);

    return { service, repository, router };
}

export type TransporteModule = ReturnType<typeof createTransporteModule>;
