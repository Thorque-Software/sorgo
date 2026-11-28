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

const login = async (email: string) => {
    const res = await request(app).post("/user/login").send({ email, password: PASSWORD_SEED });
    return res.body.token as string;
};

type Opciones = {
    choferes: { id: number }[];
    vehiculos: { id: number }[];
    acopios: { id: string }[];
    silos: { id: number }[];
};

afterAll(() => {
    db.$client.end();
});

describe("panel del transporte", () => {
    let token: string;
    let opciones: Opciones;

    beforeAll(async () => {
        token = await login("usuario_uno@example.com");
        const res = await request(app).get("/transporte/opciones").set({ Authorization: `Bearer ${token}` });
        opciones = res.body.data;
    });

    const auth = (t = token) => ({ Authorization: `Bearer ${t}` });

    const viajeValido = () => ({
        chofer: opciones.choferes[0].id,
        vehiculo: opciones.vehiculos[0].id,
        origen: opciones.acopios[0].id,
        destinos: [{ silo: opciones.silos[0].id, kg: 15000 }, { silo: opciones.silos[1].id, kg: 15000 }],
        salidaPrevista: new Date(Date.now() + 3600_000).toISOString(),
        ctg: "10999988887",
        grano: "Soja"
    });

    it("el resumen cuenta sólo lo de la empresa", async () => {
        const res = await request(app).get("/transporte/resumen").set(auth());
        expectDataResponse(res, 200);
        expect(res.body.data.camioneros.total).toBe(opciones.choferes.length);
        expect(res.body.data.proximos.every((v: { estado: string }) => v.estado === "en_curso" || v.estado === "planificado")).toBe(true);
    });

    it("un camionero no entra al panel del transporte", async () => {
        expectErrorResponse(await request(app).get("/transporte/resumen").set(auth(await login("camionero_uno@example.com"))), 403);
    });

    it("carga un viaje con varios destinos y el resumen lo cuenta como próximo", async () => {
        const antes = await request(app).get("/transporte/resumen").set(auth());
        expectCreated(await request(app).post("/transporte/viajes").set(auth()).send(viajeValido()));
        const despues = await request(app).get("/transporte/resumen").set(auth());
        expect(despues.body.data.viajes.planificado).toBe((antes.body.data.viajes.planificado ?? 0) + 1);
    });

    it("no deja asignar un camionero que no es de la empresa", async () => {
        expectErrorResponse(await request(app).post("/transporte/viajes").set(auth()).send({ ...viajeValido(), chofer: 99999 }), 404);
    });

    it("no acepta un silo repetido ni un CTG mal formado", async () => {
        const silo = opciones.silos[0].id;
        expectErrorResponse(await request(app).post("/transporte/viajes").set(auth()).send({ ...viajeValido(), destinos: [{ silo, kg: 1000 }, { silo, kg: 1000 }] }), 400);
        expectErrorResponse(await request(app).post("/transporte/viajes").set(auth()).send({ ...viajeValido(), destinos: [{ silo, kg: 70000 }] }), 400);
        expectErrorResponse(await request(app).post("/transporte/viajes").set(auth()).send({ ...viajeValido(), ctg: "123" }), 400);
    });
});
