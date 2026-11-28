import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { db } from "../src/db/client";
import { createApp } from "../src/app";
import { createOcrReaderMock } from "../src/lib/ocr";
import { createLocalDocumentStorage } from "../src/lib/storage/local";
import { createDocumentsModule } from "../src/modules/documents";
import { createUserModule } from "../src/modules/user";
import { PASSWORD_SEED } from "../seeders/users.seeder";

const samplesDir = join(
    __dirname,
    "../../docs/ejemplos-documentos/muestras-ficticias"
);

let token: string;
let baseDir: string;
let entityId: number;
let documents: ReturnType<typeof createDocumentsModule>;
let app: ReturnType<typeof createApp>;

beforeAll(async () => {
    baseDir = await mkdtemp(join(tmpdir(), "sorgo-docs-"));
    entityId = Math.floor(Math.random() * 1_000_000_000);
    documents = createDocumentsModule({
        db,
        reader: createOcrReaderMock(),
        storage: createLocalDocumentStorage({ baseDir }),
        logger: {
            info: () => undefined,
            warn: () => undefined,
            error: () => undefined
        }
    });
    app = createApp({
        user: createUserModule({ db }),
        documents
    });

    const login = await request(app)
        .post("/user/login")
        .send({ username: "usuario_uno", password: PASSWORD_SEED });
    token = login.body.token;
});

afterAll(async () => {
    documents.queue.stop();
    await rm(baseDir, { recursive: true, force: true });
    await db.$client.end();
});

const auth = () => ({ Authorization: `Bearer ${token}` });

describe("documentos", () => {
    let id: string;

    it("sube una imagen y la procesa en background", async () => {
        const res = await request(app)
            .post("/documents")
            .set(auth())
            .field("entityType", "driver")
            .field("entityId", String(entityId))
            .attach("files", join(samplesDir, "dni.png"));

        expect(res.status).toBe(202);
        expect(res.body.success).toBe(true);
        expect(res.body.data.status).toBe("queue");
        id = res.body.data.id;
    });

    it("consulta el resultado normalizado", async () => {
        let detail: Record<string, unknown> | undefined;

        for (let attempt = 0; attempt < 50; attempt += 1) {
            const res = await request(app)
                .get(`/documents/${id}`)
                .set(auth());

            expect(res.status).toBe(200);
            detail = res.body.data;
            if (detail?.status === "done" || detail?.status === "failed") break;

            await new Promise((resolve) => setTimeout(resolve, 50));
        }

        expect(detail?.status).toBe("done");
        expect(detail?.noDetectados).toEqual([
            "licencia",
            "seguro",
            "cedula_verde",
            "vtv",
            "cpe",
            "cupo"
        ]);

        const documentos = detail?.documentos as Array<Record<string, unknown>>;
        expect(documentos).toHaveLength(1);
        expect(documentos[0].tipo).toBe("dni");
        expect((documentos[0].datos as Record<string, unknown>).numero_dni).toBe(
            "30123456"
        );
    });

    it("rechaza un formato no soportado", async () => {
        const res = await request(app)
            .post("/documents")
            .set(auth())
            .attach("files", Buffer.from("no es una imagen"), "nota.txt");

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
    });

    it("lista las cargas y sirve el archivo original", async () => {
        const list = await request(app)
            .get(`/documents?entityType=driver&entityId=${entityId}`)
            .set(auth());

        expect(list.status).toBe(200);
        expect(list.body.items).toHaveLength(1);
        expect(list.body.pagination.total).toBe(1);

        const file = await request(app)
            .get(`/documents/${id}/files/0`)
            .set(auth());

        expect(file.status).toBe(200);
        expect(file.headers["content-type"]).toContain("image/png");
    });
});
