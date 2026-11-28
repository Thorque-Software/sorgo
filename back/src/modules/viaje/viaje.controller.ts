import { RequestHandler } from "express";
import { ok } from "../../lib/http/responses";
import { ViajeService } from "./viaje.service";

export type ViajeControllerDeps = {
    service: ViajeService;
};

export function createViajeController({ service }: ViajeControllerDeps) {
    const actual: RequestHandler = async (_req, res) => {
        ok(res, await service.viajeActual(res.locals.user.id));
    };

    return { actual };
}

export type ViajeController = ReturnType<typeof createViajeController>;
