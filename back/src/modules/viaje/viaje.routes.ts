import express from "express";
import { requireRole } from "../../lib/auth/auth";
import { ViajeController } from "./viaje.controller";

export function createViajeRoutes(controller: ViajeController) {
    const router = express.Router();

    router.get("/actual", requireRole("camionero"), controller.actual);

    return router;
}
