import express from "express";
import { requireRole } from "../../lib/auth/auth";
import { ViajeController } from "./viaje.controller";

export function createViajeRoutes(controller: ViajeController) {
    const router = express.Router();

    router.use(requireRole("camionero"));
    router.get("/", controller.lista);
    router.get("/:id", controller.detalle);
    router.post("/:id/avanzar", controller.avanzar);

    return router;
}
