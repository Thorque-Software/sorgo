import express from "express";
import { auth } from "../../lib/auth/auth";
import type { DocumentsController } from "./documents.controller";
import { documentsUpload } from "./documents.upload";

export function createDocumentsRoutes(controller: DocumentsController) {
    const router = express.Router();

    router.post("/", auth, documentsUpload, controller.upload);
    router.get("/", auth, controller.list);
    router.post("/:id/validate", auth, controller.validate);
    router.post("/:id/review", auth, controller.review);
    router.get("/:id", auth, controller.getOne);
    router.get("/:id/files/:index", auth, controller.getFile);

    return router;
}
