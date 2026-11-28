import express, { Request, Response } from "express";
import { NotFound } from "bradb";
import { z } from "zod";
import { conErrores } from "../http/conErrores";

const TOMTOM_FLOW_URL = "https://api.tomtom.com/traffic/map/4/tile/flow/relative0";

const coordenadasDeTile = z.object({
    z: z.coerce.number().int().min(0).max(22),
    x: z.coerce.number().int().min(0),
    y: z.coerce.number().int().min(0)
});

// El navegador nunca ve la clave de TomTom: pide las imágenes de tránsito a
// esta ruta y el back las trae con la clave. Un minuto de cache alcanza para
// que mover el mapa no gaste cupo y el tránsito siga siendo "de ahora".
export function createTransitoRoutes({ apiKey }: { apiKey: string | undefined }) {
    const router = express.Router();

    const tile = async (req: Request, res: Response) => {
        if (!apiKey) throw new NotFound("La capa de tránsito necesita una clave de TomTom");

        const { z: zoom, x, y } = coordenadasDeTile.parse(req.params);
        const respuesta = await fetch(`${TOMTOM_FLOW_URL}/${zoom}/${x}/${y}.png?key=${apiKey}`);

        if (!respuesta.ok) {
            res.status(502).end();
            return;
        }

        res.set({ "Content-Type": "image/png", "Cache-Control": "private, max-age=60" });
        res.send(Buffer.from(await respuesta.arrayBuffer()));
    };

    router.get("/:z/:x/:y.png", conErrores(tile));

    return router;
}
