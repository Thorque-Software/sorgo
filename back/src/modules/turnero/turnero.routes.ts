import express from "express";
import { requireRole } from "../../lib/auth/auth";
import { TurneroController } from "./turnero.controller";

export function createTurneroRoutes(controller: TurneroController) {
    const router = express.Router();

    router.use(requireRole("silo"));
    router.get("/mio", controller.estado);
    router.get("/mio/stock", controller.stock);
    router.put("/mio/dias/:fecha", controller.configurarDia);
    router.post("/mio/turnos", controller.asignarManual);
    router.post("/mio/turnos/:turnoId/reprogramar", controller.reprogramar);
    router.post("/mio/ingresos", controller.validarIngreso);

    return router;
}
