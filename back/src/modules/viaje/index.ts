import { Database } from "../../db/client";
import { Ruteador } from "../../lib/routing/routing.types";
import type { TurneroService } from "../turnero";
import type { DocumentsService } from "../documents";
import { createViajeRepository } from "./viaje.repository";
import { createViajeService } from "./viaje.service";
import { createViajeController } from "./viaje.controller";
import { createViajeRoutes } from "./viaje.routes";

export type { ViajeDetalle, ViajeResumen, ViajeService } from "./viaje.service";
export type { ViajeRepository } from "./viaje.repository";

export type ViajeModuleDeps = {
    db: Database;
    ruteador: Ruteador;
    turnero: TurneroService;
    documentos: Pick<DocumentsService, "ultimoLegajoPorEntidad">;
};

export function createViajeModule({ db, ruteador, turnero, documentos }: ViajeModuleDeps) {
    const repository = createViajeRepository({ db });
    const service = createViajeService({ db, repository, ruteador, turnero, documentos });
    const controller = createViajeController({ service });
    const router = createViajeRoutes(controller);

    return { service, repository, router };
}

export type ViajeModule = ReturnType<typeof createViajeModule>;
