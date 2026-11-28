import express from "express";
import { requireRole } from "../../lib/auth/auth";
import { ChoferController } from "./chofer.controller";

export function createChoferRoutes(controller: ChoferController) {
    const router = express.Router();

    // El padron de camioneros es de la empresa de transporte (y del admin);
    // el camionero ve sus propios viajes, no la lista de sus compañeros.
    router.use(requireRole("transporte", "admin"));
    router.get("/", controller.lista);
    router.post("/", controller.crear);
    router.get("/:id", controller.detalle);
    router.get("/:id/legajo", controller.legajo);
    router.post("/:id/legajo/validar", controller.validarLegajo);
    router.post("/:id/legajo/aplicar", controller.aplicarDelLegajo);

    return router;
}
