import { RequestHandler } from "express";
import { ok, updated } from "../../lib/http/responses";
import { ViajeService } from "./viaje.service";
import { avanzarValidator, viajeIdValidator } from "./viaje.validator";

export type ViajeControllerDeps = {
    service: ViajeService;
};

const MENSAJES_DE_PASO: Record<string, string> = {
    salir: "Saliste. Buen viaje.",
    llegar: "Llegada registrada.",
    completar: "Parada completada."
};

export function createViajeController({ service }: ViajeControllerDeps) {
    const lista: RequestHandler = async (_req, res) => {
        ok(res, await service.misViajes(res.locals.user.id));
    };

    const detalle: RequestHandler = async (req, res) => {
        const { id } = viajeIdValidator.parse(req.params);
        ok(res, await service.detalle(res.locals.user.id, id));
    };

    const avanzar: RequestHandler = async (req, res) => {
        const { id } = viajeIdValidator.parse(req.params);
        const { paso } = avanzarValidator.parse(req.body);
        const resultado = await service.avanzar(res.locals.user.id, id, paso);
        const mensaje = resultado.viajeFinalizado ? "Viaje terminado." : MENSAJES_DE_PASO[paso.split(":")[0]];

        updated(res, resultado, mensaje);
    };

    return { lista, detalle, avanzar };
}

export type ViajeController = ReturnType<typeof createViajeController>;
