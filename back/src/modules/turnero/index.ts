import { Database } from "../../db/client";
import { createTurneroRepository } from "./turnero.repository";
import { createTurneroService } from "./turnero.service";
import { createTurneroController } from "./turnero.controller";
import { createTurneroRoutes } from "./turnero.routes";

export type { TurneroService, ParadaConSilo } from "./turnero.service";
export type { Turno } from "./turnero.types";

export type TurneroModuleDeps = {
    db: Database;
};

export function createTurneroModule({ db }: TurneroModuleDeps) {
    const repository = createTurneroRepository({ db });
    const service = createTurneroService({ db, repository });
    const controller = createTurneroController({ service });
    const router = createTurneroRoutes(controller);

    return { service, repository, router };
}

export type TurneroModule = ReturnType<typeof createTurneroModule>;
