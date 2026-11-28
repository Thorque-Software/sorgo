import { RequestHandler } from "express";
import { created, ok } from "../../lib/http/responses";
import { TransporteService } from "./transporte.service";
import { crearViajeValidator } from "./transporte.validator";

export type TransporteControllerDeps = {
    service: TransporteService;
};

export function createTransporteController({ service }: TransporteControllerDeps) {
    const resumen: RequestHandler = async (_req, res) => {
        ok(res, await service.resumen(res.locals.user.id));
    };

    const opciones: RequestHandler = async (_req, res) => {
        ok(res, await service.opciones(res.locals.user.id));
    };

    const crearViaje: RequestHandler = async (req, res) => {
        const viaje = await service.crearViaje(res.locals.user.id, crearViajeValidator.parse(req.body));
        created(res, viaje, "Viaje cargado. El camionero ya lo ve en su app.");
    };

    return { resumen, opciones, crearViaje };
}

export type TransporteController = ReturnType<typeof createTransporteController>;
