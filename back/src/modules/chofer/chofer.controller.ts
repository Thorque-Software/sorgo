import { RequestHandler } from "express";
import { created, ok } from "../../lib/http/responses";
import { ChoferService } from "./chofer.service";
import { choferValidator } from "./chofer.validator";

export type ChoferControllerDeps = {
    service: ChoferService;
};

export function createChoferController({ service }: ChoferControllerDeps) {
    const lista: RequestHandler = async (_req, res) => {
        ok(res, await service.listar(res.locals.user.id));
    };

    const detalle: RequestHandler = async (req, res) => {
        const { id } = choferValidator.pk.parse(req.params);
        ok(res, await service.detalle(res.locals.user.id, id));
    };

    const crear: RequestHandler = async (req, res) => {
        const body = choferValidator.crear.parse(req.body);
        const chofer = await service.crear(res.locals.user.id, body);

        created(res, chofer, "Camionero creado correctamente");
    };

    return { lista, detalle, crear };
}

export type ChoferController = ReturnType<typeof createChoferController>;
