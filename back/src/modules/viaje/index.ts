import { Database } from "../../db/client";
import { Ruteador } from "../../lib/routing/routing.types";
import { createViajeRepository } from "./viaje.repository";
import { createViajeService } from "./viaje.service";
import { createViajeController } from "./viaje.controller";
import { createViajeRoutes } from "./viaje.routes";

export type { ViajeDetalle, ViajeResumen, ViajeService } from "./viaje.service";
export type { ViajeRepository } from "./viaje.repository";

export type ViajeModuleDeps = {
    db: Database;
    ruteador: Ruteador;
};

export function createViajeModule({ db, ruteador }: ViajeModuleDeps) {
    const repository = createViajeRepository({ db });
    const service = createViajeService({ db, repository, ruteador });
    const controller = createViajeController({ service });
    const router = createViajeRoutes(controller);

    return { service, repository, router };
}

export type ViajeModule = ReturnType<typeof createViajeModule>;
