import express from "express";
import { auth, requireRole } from "../../lib/auth/auth";
import type { DocumentsController } from "./documents.controller";
import { documentsUpload } from "./documents.upload";

export function createDocumentsRoutes(controller: DocumentsController) {
    const router = express.Router();

    // Los legajos los carga y revisa el transporte (o un admin): un camionero
    // o una portería no listan ni validan documentación de nadie.
    router.use(auth, requireRole("transporte", "admin"));
    router.post("/", documentsUpload, controller.upload);
    router.get("/", controller.list);
    router.post("/:id/validate", controller.validate);
    router.post("/:id/review", controller.review);
    router.get("/:id", controller.getOne);
    router.get("/:id/files/:index", controller.getFile);

    return router;
}
