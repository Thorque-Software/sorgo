import type { RequestHandler } from "express";
import { list, ok, success, updated } from "../../lib/http/responses";
import type { DocumentsService } from "./documents.service";
import { toUploadFiles } from "./documents.upload";
import { documentsValidator } from "./documents.validator";

export type DocumentsControllerDeps = {
    service: DocumentsService;
};

export function createDocumentsController({
    service
}: DocumentsControllerDeps) {
    const upload: RequestHandler = async (req, res) => {
        const body = documentsValidator.upload.parse(req.body ?? {});
        const files = toUploadFiles(req.files as Express.Multer.File[]);
        const batch = await service.upload({
            uploadedBy: res.locals.user.id,
            files,
            entityType: body.entityType,
            entityId: body.entityId,
            referencia: body.referencia
        });

        success(res, 202, batch, "Documentos recibidos; la lectura sigue en segundo plano");
    };

    const getOne: RequestHandler = async (req, res) => {
        const { id } = documentsValidator.publicId.parse(req.params);
        ok(res, await service.getOne(id));
    };

    const getFile: RequestHandler = async (req, res) => {
        const { id, index } = documentsValidator.file.parse(req.params);
        const file = await service.getFile(id, index);
        res.type(file.mimeType);
        res.sendFile(file.path);
    };

    const listAll: RequestHandler = async (req, res) => {
        const query = documentsValidator.list.parse(req.query);
        const result = await service.list(query);
        list(res, result.items, result);
    };

    const validate: RequestHandler = async (req, res) => {
        const { id } = documentsValidator.publicId.parse(req.params);
        const context = documentsValidator.validation.parse(req.body ?? {});
        ok(res, await service.validate(id, context));
    };

    const review: RequestHandler = async (req, res) => {
        const { id } = documentsValidator.publicId.parse(req.params);
        const body = documentsValidator.review.parse(req.body ?? {});
        updated(
            res,
            await service.review(id, res.locals.user.id, body),
            "Revisión manual registrada"
        );
    };

    return {
        upload,
        getOne,
        getFile,
        list: listAll,
        validate,
        review
    };
}

export type DocumentsController = ReturnType<typeof createDocumentsController>;
