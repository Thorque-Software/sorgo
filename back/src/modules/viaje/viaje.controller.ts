import { RequestHandler } from "express";
import { ok, updated } from "../../lib/http/responses";
import { ViajeService } from "./viaje.service";
import { avanzarValidator } from "./viaje.validator";

export type ViajeControllerDeps = {
    service: ViajeService;
};

const MENSAJES_DE_PASO: Record<string, string> = {
    salir: "Saliste. Buen viaje.",
    llegar: "Llegada registrada.",
    completar: "Parada completada."
};

export function createViajeController({ service }: ViajeControllerDeps) {
    const actual: RequestHandler = async (_req, res) => {
        ok(res, await service.viajeActual(res.locals.user.id));
    };

    const avanzar: RequestHandler = async (req, res) => {
        const { paso } = avanzarValidator.parse(req.body);
        const resultado = await service.avanzar(res.locals.user.id, paso);
        const mensaje = resultado.viajeFinalizado ? "Viaje terminado." : MENSAJES_DE_PASO[paso.split(":")[0]];

        updated(res, resultado, mensaje);
    };

    return { actual, avanzar };
}

export type ViajeController = ReturnType<typeof createViajeController>;
