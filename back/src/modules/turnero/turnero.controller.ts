import { RequestHandler } from "express";
import { created, ok, updated } from "../../lib/http/responses";
import { TurneroService } from "./turnero.service";
import {
    configuracionDiaValidator,
    fechaValidator,
    ingresoValidator,
    reprogramarValidator,
    turnoIdValidator,
    turnoManualValidator
} from "./turnero.validator";

export type TurneroControllerDeps = {
    service: TurneroService;
};

// Todas las rutas son de la portería del silo de la cuenta logueada: el silo
// sale del token, nunca del pedido.
export function createTurneroController({ service }: TurneroControllerDeps) {
    const estado: RequestHandler = async (_req, res) => {
        ok(res, await service.estadoDeCuenta(res.locals.user.id));
    };

    const stock: RequestHandler = async (_req, res) => {
        ok(res, await service.stockDeCuenta(res.locals.user.id));
    };

    const configurarDia: RequestHandler = async (req, res) => {
        const { fecha } = fechaValidator.parse(req.params);
        const cambios = configuracionDiaValidator.parse(req.body);
        updated(res, await service.configurarDia(res.locals.user.id, fecha, cambios), `Configuración del ${fecha} actualizada.`);
    };

    const asignarManual: RequestHandler = async (req, res) => {
        const resultado = await service.asignarManual(res.locals.user.id, turnoManualValidator.parse(req.body));
        const { turno } = resultado;
        created(res, resultado, `Turno del ${turno.fecha} a las ${turno.slotInicio} asignado en dársena ${turno.darsena}.`);
    };

    const reprogramar: RequestHandler = async (req, res) => {
        const { turnoId } = turnoIdValidator.parse(req.params);
        const { minutos } = reprogramarValidator.parse(req.body ?? {});
        const resultado = await service.reprogramar(res.locals.user.id, turnoId, minutos);
        const { turno } = resultado;
        updated(res, resultado, `Reprogramado: nuevo turno ${turno.fecha} ${turno.slotInicio}, dársena ${turno.darsena}. QR actualizado.`);
    };

    const validarIngreso: RequestHandler = async (req, res) => {
        const { codigo } = ingresoValidator.parse(req.body);
        const resultado = await service.validarIngreso(res.locals.user.id, codigo);
        const { turno, reubicado, llegada } = resultado;
        const cuando = turno.fecha === llegada.fecha ? turno.slotInicio : `${turno.fecha} ${turno.slotInicio}`;
        const mensaje = reubicado
            ? `Pase de ${turno.patente} validado. Primer hueco libre: ${cuando}, dársena ${turno.darsena}.`
            : `Pase de ${turno.patente} validado. Ingreso confirmado en dársena ${turno.darsena}.`;

        updated(res, resultado, mensaje);
    };

    return { estado, stock, configurarDia, asignarManual, reprogramar, validarIngreso };
}

export type TurneroController = ReturnType<typeof createTurneroController>;
