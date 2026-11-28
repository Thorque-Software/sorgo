import { Database } from "../../db/client";
import type { UserService } from "../user";
import type { ViajeService } from "../viaje";
import { createChoferRepository } from "./chofer.repository";
import { createChoferService } from "./chofer.service";
import { createChoferController } from "./chofer.controller";
import { createChoferRoutes } from "./chofer.routes";

export type { Chofer, ChoferInsert, CrearChoferInput } from "./chofer.validator";
export type { ChoferService, ChoferListado, EstadoChofer } from "./chofer.service";
export type { ChoferRepository } from "./chofer.repository";

export type ChoferModuleDeps = {
    db: Database;
    usuarios: Pick<UserService, "crearCuenta">;
    viaje: Pick<ViajeService, "viajesDeTransporte">;
};

export function createChoferModule({ db, usuarios, viaje }: ChoferModuleDeps) {
    const repository = createChoferRepository({ db });
    const service = createChoferService({ db, repository, usuarios, viaje });
    const controller = createChoferController({ service });
    const router = createChoferRoutes(controller);

    return { service, repository, router };
}

export type ChoferModule = ReturnType<typeof createChoferModule>;
