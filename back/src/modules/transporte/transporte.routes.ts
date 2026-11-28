import express from "express";
import { requireRole } from "../../lib/auth/auth";
import { TransporteController } from "./transporte.controller";

export function createTransporteRoutes(controller: TransporteController) {
    const router = express.Router();

    router.use(requireRole("transporte", "admin"));
    router.get("/resumen", controller.resumen);
    router.get("/opciones", controller.opciones);
    router.post("/viajes", controller.crearViaje);

    return router;
}
