import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import { db } from "../src/db/client";
import { createApp } from "../src/app";
import { createOcrReaderMock } from "../src/lib/ocr";
import { createOsrmRuteador } from "../src/lib/routing/osrm";
import { createSimulacionRoutes } from "../src/lib/simulacion/simulacion.routes";
import { createLocalDocumentStorage } from "../src/lib/storage/local";
import { createTransitoRoutes } from "../src/lib/transito/transito.routes";
import { createDocumentsModule } from "../src/modules/documents";
import { createChoferModule } from "../src/modules/chofer";
import { createUserModule } from "../src/modules/user";
import { createViajeModule } from "../src/modules/viaje";
import { createTurneroModule } from "../src/modules/turnero";
import { createTransporteModule, createVerificadorDeEntidades } from "../src/modules/transporte";
import { PASSWORD_SEED } from "../seeders/users.seeder";

const samplesDir = join(
    __dirname,
    "../../docs/ejemplos-documentos/muestras-ficticias"
);

const validationContext = {
    fechaViaje: "2026-11-28",
    driver: {
        nombre: "JUAN CARLOS",
        apellido: "PÉREZ",
        dni: "30123456",
        cuit: "20301234563",
        licenciaNumero: "30123456"
    },
    vehicle: {
        dominio: "AB123CD",
        dominioAcoplado: "AC456DE",
        tipo: "articulado",
        chasis: "9BSR4500000000000"
    },
    trip: {
        plantaCodigo: "20573",
        numeroTurno: "NM32009999",
        campania: "2526",
        especie: "SOJA",
        pesoBrutoKg: 45000,
        pesoTaraKg: 15000,
        pesoNetoKg: 30000
    },
    carrier: {
        nombre: "TRANSPORTE LOS PRIMOS S.A.",
        cuit: "30712345678"
    }
};

let token: string;
let baseDir: string;
let entityId: number;
let documents: ReturnType<typeof createDocumentsModule>;
let app: ReturnType<typeof createApp>;

beforeAll(async () => {
    baseDir = await mkdtemp(join(tmpdir(), "sorgo-docs-"));
    // Un camionero real de usuario_uno: subir un legajo para un id ajeno o
    // inexistente ahora se rechaza.
    const [choferDeLaEmpresa] = (
        await db.execute<{ id: number }>(
            sql`select c.id from choferes c join users u on u.id = c."user" where u.email = 'usuario_uno@example.com' order by c.id limit 1`
        )
    ).rows;
    entityId = choferDeLaEmpresa.id;
    await db.execute(sql`TRUNCATE document_batches RESTART IDENTITY CASCADE`);
    documents = createDocumentsModule({
        db,
        reader: createOcrReaderMock(),
        storage: createLocalDocumentStorage({ baseDir }),
        entidades: createVerificadorDeEntidades({ db }),
        logger: {
            info: () => undefined,
            warn: () => undefined,
            error: () => undefined
        }
    });
    const ruteador = createOsrmRuteador();
    const turnero = createTurneroModule({ db });
    const user = createUserModule({ db });
    const viaje = createViajeModule({ db, ruteador, turnero: turnero.service, documentos: documents.service });
    const chofer = createChoferModule({ db, usuarios: user.service, viaje: viaje.service, documentos: documents.service });
    app = createApp({
        user,
        documents,
        turnero,
        viaje,
        chofer,
        transporte: createTransporteModule({ db, choferes: chofer.service, viajes: viaje.service }),
        transito: createTransitoRoutes({ apiKey: undefined }),
        simulacion: createSimulacionRoutes({ ruteador })
    });

    const login = await request(app)
        .post("/user/login")
        .send({
            email: "usuario_uno@example.com",
            password: PASSWORD_SEED
        });
    token = login.body.token;
});

afterAll(async () => {
    documents.queue.stop();
    await rm(baseDir, { recursive: true, force: true });
    await db.$client.end();
});

const auth = () => ({ Authorization: `Bearer ${token}` });

async function waitForDone(id: string) {
    let detail: Record<string, unknown> | undefined;

    for (let attempt = 0; attempt < 50; attempt += 1) {
        const res = await request(app).get(`/documents/${id}`).set(auth());
        expect(res.status).toBe(200);
        detail = res.body.data;
        if (detail?.status === "done" || detail?.status === "failed") break;
        await new Promise((resolve) => setTimeout(resolve, 50));
    }

    return detail;
}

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
        const detail = await waitForDone(id);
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

    it("valida el legajo completo y persiste el semáforo", async () => {
        let upload = request(app)
            .post("/documents")
            .set(auth())
            .field("entityType", "driver")
            .field("entityId", String(entityId))
            .field("referencia", "Legajo completo");

        for (const file of [
            "dni.png",
            "licencia.png",
            "seguro.png",
            "cedula.png",
            "vtv.png",
            "cpe.png",
            "cupo.png"
        ]) {
            upload = upload.attach("files", join(samplesDir, file));
        }

        const created = await upload;
        expect(created.status).toBe(202);

        const detail = await waitForDone(created.body.data.id);
        expect(detail?.status).toBe("done");

        const validation = await request(app)
            .post(`/documents/${created.body.data.id}/validate`)
            .set(auth())
            .send(validationContext);

        expect(validation.status).toBe(200);
        expect(validation.body.data.semaforo).toBe("verde");
        expect(validation.body.data.puedeEmitirQr).toBe(true);

        const after = await request(app)
            .get(`/documents/${created.body.data.id}`)
            .set(auth());

        expect(after.body.data.semaforo).toBe("verde");
        expect(after.body.data.validation.semaforo).toBe("verde");

        // Un amarillo se puede aprobar a mano y habilita el QR.
        const yellow = await request(app)
            .post(`/documents/${created.body.data.id}/validate`)
            .set(auth())
            .send({ ...validationContext, fechaViaje: "2026-11-27" });
        expect(yellow.body.data.semaforo).toBe("amarillo");

        const approved = await request(app)
            .post(`/documents/${created.body.data.id}/review`)
            .set(auth())
            .send({
                decision: "aprobado",
                motivo: "Revisado por el operador"
            });

        expect(approved.status).toBe(200);
        expect(approved.body.data.reviewStatus).toBe("aprobado");
        expect(approved.body.data.semaforo).toBe("amarillo");
        expect(approved.body.data.semaforoEfectivo).toBe("verde");
        expect(approved.body.data.puedeEmitirQr).toBe(true);

        const cpeDocument = approved.body.data.documentos.find(
            (doc: { tipo: string }) => doc.tipo === "cpe"
        );
        expect(cpeDocument).toBeDefined();

        const withoutReason = await request(app)
            .post(`/documents/${created.body.data.id}/review`)
            .set(auth())
            .send({ decision: "rechazado" });
        expect(withoutReason.status).toBe(400);

        const rejected = await request(app)
            .post(`/documents/${created.body.data.id}/review`)
            .set(auth())
            .send({
                decision: "rechazado",
                motivo: "La CPE no coincide con el acoplado",
                documentoId: cpeDocument.id
            });

        expect(rejected.status).toBe(200);
        expect(rejected.body.data.reviewStatus).toBe("rechazado");
        expect(rejected.body.data.semaforoEfectivo).toBe("rojo");
        expect(rejected.body.data.puedeEmitirQr).toBe(false);

        const red = await request(app)
            .post(`/documents/${created.body.data.id}/validate`)
            .set(auth())
            .send({
                ...validationContext,
                vehicle: {
                    ...validationContext.vehicle,
                    dominio: "ZZ999ZZ"
                }
            });
        expect(red.body.data.semaforo).toBe("rojo");

        const cannotApprove = await request(app)
            .post(`/documents/${created.body.data.id}/review`)
            .set(auth())
            .send({ decision: "aprobado", motivo: "Forzar" });

        expect(cannotApprove.status).toBe(400);
        expect(cannotApprove.body.errors[0].message).toContain("rojo");
    });
});
