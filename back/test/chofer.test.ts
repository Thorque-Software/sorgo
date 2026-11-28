import { describe, expect, it, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { join } from "path";
import * as dotenv from "dotenv";

dotenv.config({ path: join(__dirname, "../.env") });

import { db } from "../src/db/client";
import { createContainer } from "../src/container";
import { createApp } from "../src/app";
import { PASSWORD_SEED } from "../seeders/users.seeder";
import { expectCreated, expectDataResponse, expectErrorResponse } from "./util";

const app = createApp(createContainer());

const login = async (email: string, password = PASSWORD_SEED) => {
    const res = await request(app).post("/user/login").send({ email, password });
    return res.body.token as string;
};

type ChoferListado = {
    id: number;
    nombre: string;
    apellido: string;
    dni: string;
    email: string;
    estado: "en_viaje" | "disponible" | "sin_viajes";
    conteo: { total: number; enCurso: number; planificados: number };
};

const nuevoChofer = {
    nombre: "Marta",
    apellido: "Gómez",
    dni: "28111222",
    cuit: "27281112223",
    email: "marta.gomez@example.com",
    password: "camionera1"
};

afterAll(() => {
    db.$client.end();
});

describe("camioneros del transporte", () => {
    let token: string;
    let choferes: ChoferListado[];
    // Juan Pérez es el camionero del seed con un viaje en curso y historial completo.
    let juan: ChoferListado;

    beforeAll(async () => {
        token = await login("usuario_uno@example.com");
        const res = await request(app).get("/choferes").set({ Authorization: `Bearer ${token}` });
        choferes = res.body.data;
        juan = choferes.find((c) => c.dni === "30123456")!;
    });

    it("lista sólo los camioneros de la empresa, por apellido, con su estado operativo", () => {
        expect(choferes.map((c) => c.apellido)).toEqual(["Ferreyra", "Pérez"]);
        expect(juan).toMatchObject({
            nombre: "Juan",
            apellido: "Pérez",
            estado: "en_viaje",
            conteo: { total: 6, enCurso: 1, planificados: 3 }
        });
    });

    it("el detalle trae todos los viajes del camionero", async () => {
        const res = await request(app).get(`/choferes/${juan.id}`).set({ Authorization: `Bearer ${token}` });
        expectDataResponse(res, 200);
        expect(res.body.data.estado).toBe("en_viaje");
        expect(res.body.data.viajes.map((v: { estado: string }) => v.estado)).toEqual([
            "en_curso",
            "planificado",
            "planificado",
            "planificado",
            "finalizado",
            "finalizado"
        ]);
    });

    it("un camionero no ve el padrón de la empresa", async () => {
        const camionero = await login("camionero_uno@example.com");
        expectErrorResponse(await request(app).get("/choferes").set({ Authorization: `Bearer ${camionero}` }), 403);
    });

    it("un camionero de otra empresa no existe para este transporte", async () => {
        // Se registra una empresa nueva en vez de usar usuario_dos: user.test
        // le cambia el email a esa cuenta y el orden entre archivos no es fijo.
        const otra = { username: "otra_empresa", email: "otra.empresa@example.com", password: "transporte1" };
        await request(app).post("/user/register").send(otra);
        const tokenOtra = await login(otra.email, otra.password);

        expectErrorResponse(await request(app).get(`/choferes/${juan.id}`).set({ Authorization: `Bearer ${tokenOtra}` }), 404);
    });

    it("crea el camionero con su cuenta y arranca sin viajes", async () => {
        const res = await request(app).post("/choferes").set({ Authorization: `Bearer ${token}` }).send(nuevoChofer);
        expectCreated(res);
        expect(res.body.data).toMatchObject({ dni: nuevoChofer.dni, email: nuevoChofer.email, estado: "sin_viajes" });

        const listado = await request(app).get("/choferes").set({ Authorization: `Bearer ${token}` });
        expect(listado.body.data).toHaveLength(choferes.length + 1);
        expect(listado.body.data.map((c: ChoferListado) => c.dni)).toContain(nuevoChofer.dni);
    });

    it("el camionero nuevo puede entrar y todavía no tiene viajes", async () => {
        const suToken = await login(nuevoChofer.email, nuevoChofer.password);
        const res = await request(app).get("/viajes").set({ Authorization: `Bearer ${suToken}` });
        expectDataResponse(res, 200);
        expect(res.body.data).toEqual([]);
    });

    it("no se repite el DNI dentro de la empresa", async () => {
        const res = await request(app)
            .post("/choferes")
            .set({ Authorization: `Bearer ${token}` })
            .send({ ...nuevoChofer, dni: nuevoChofer.dni, email: "otra.marta@example.com" });
        expectErrorResponse(res, 409);
    });

    it("el legajo de un camionero sin documentos viene vacío y no se puede cruzar ni aplicar", async () => {
        const carlos = choferes.find((c) => c.apellido === "Ferreyra")!;
        const res = await request(app).get(`/choferes/${carlos.id}/legajo`).set({ Authorization: `Bearer ${token}` });
        expectDataResponse(res, 200);
        expect(res.body.data).toEqual({ legajo: null, cruce: [], licencia: null });

        expectErrorResponse(await request(app).post(`/choferes/${carlos.id}/legajo/validar`).set({ Authorization: `Bearer ${token}` }), 404);
        expectErrorResponse(
            await request(app).post(`/choferes/${carlos.id}/legajo/aplicar`).set({ Authorization: `Bearer ${token}` }).send({ campos: ["dni"] }),
            404
        );
    });

    it("no se puede subir un legajo a nombre de un camionero de otra empresa", async () => {
        const otra = { username: "otra_empresa_docs", email: "otra.docs@example.com", password: "transporte1" };
        await request(app).post("/user/register").send(otra);
        const tokenOtra = await login(otra.email, otra.password);

        const res = await request(app)
            .post("/documents")
            .set({ Authorization: `Bearer ${tokenOtra}` })
            .field("entityType", "driver")
            .field("entityId", String(juan.id))
            .attach("files", Buffer.from("%PDF-1.4"), "dni.pdf");
        expectErrorResponse(res, 404);
    });

    it("un camionero no lista ni lee legajos", async () => {
        const camionero = await login("camionero_uno@example.com");
        expectErrorResponse(await request(app).get("/documents").set({ Authorization: `Bearer ${camionero}` }), 403);
    });

    it("no se repite el email entre cuentas", async () => {
        const res = await request(app)
            .post("/choferes")
            .set({ Authorization: `Bearer ${token}` })
            .send({ ...nuevoChofer, dni: "28999888", email: nuevoChofer.email });
        expectErrorResponse(res, 400);
    });
});
