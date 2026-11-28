import { NextFunction, Request, RequestHandler, Response } from "express";

// Las rutas que viven fuera de un controller (capas del mapa, simulación)
// hacen await de servicios externos: si fallan, el error tiene que llegar a
// `handleErrors` por `next` en vez de quedar como promesa rechazada.
export const conErrores =
    (handler: (req: Request, res: Response) => Promise<void>): RequestHandler =>
    (req, res, next: NextFunction) => {
        handler(req, res).catch(next);
    };
