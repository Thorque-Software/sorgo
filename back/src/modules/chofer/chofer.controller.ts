import { RequestHandler } from "express";
import { created, ok, updated } from "../../lib/http/responses";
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

    const legajo: RequestHandler = async (req, res) => {
        const { id } = choferValidator.pk.parse(req.params);
        ok(res, await service.legajo(res.locals.user.id, id));
    };

    const validarLegajo: RequestHandler = async (req, res) => {
        const { id } = choferValidator.pk.parse(req.params);
        updated(res, await service.validarLegajo(res.locals.user.id, id), "Legajo cruzado con la ficha");
    };

    const aplicarDelLegajo: RequestHandler = async (req, res) => {
        const { id } = choferValidator.pk.parse(req.params);
        const { campos } = choferValidator.aplicarDelLegajo.parse(req.body);
        updated(res, await service.aplicarDelLegajo(res.locals.user.id, id, campos), "Ficha actualizada con lo leído");
    };

    return { lista, detalle, crear, legajo, validarLegajo, aplicarDelLegajo };
}

export type ChoferController = ReturnType<typeof createChoferController>;
