import { describe, expect, it, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { join } from "path";
import * as dotenv from "dotenv";

dotenv.config({ path: join(__dirname, "../.env") });

import { db } from "../src/db/client";
import { createContainer } from "../src/container";
import { createApp } from "../src/app";
import { PASSWORD_SEED } from "../seeders/users.seeder";
import { expectErrorResponse, expectUpdated } from "./util";

const app = createApp(createContainer());

const login = async (username: string) => {
    const res = await request(app).post("/user/login").send({ email: `${username}@example.com`, password: PASSWORD_SEED });
    return res.body.token as string;
};

type Turno = { turnoId: string; qrToken: string; estado: string; fecha: string };

afterAll(() => {
    db.$client.end();
});

describe("turnero del silo", () => {
    let silo: string;

    beforeAll(async () => {
        silo = await login("silo_uno");
    });

    const conSilo = (token = silo) => ({ Authorization: `Bearer ${token}` });

    it("la portería ve su silo con los días configurados y los turnos cargados", async () => {
        const res = await request(app).get("/silos/mio").set(conSilo());
        expect(res.status).toBe(200);
        expect(res.body.data.configuracion.nombre).toBe("Puerto General San Martín");
        expect(Object.keys(res.body.data.configuracion.dias)).toHaveLength(14);
        expect(res.body.data.turnos.length).toBeGreaterThan(0);
    });

    it("la portería ve el stock del silo y la carga que viene en camino", async () => {
        const res = await request(app).get("/silos/mio/stock").set(conSilo());
        expect(res.status).toBe(200);
        const { capacidadKg, stockKg, entranteKg, camiones } = res.body.data;
        expect(stockKg).toBeLessThanOrEqual(capacidadKg);
        expect(entranteKg).toBe(camiones.reduce((total: number, c: { kg: number | null }) => total + (c.kg ?? 0), 0));
    });

    it("un camionero no puede operar el turnero", async () => {
        expectErrorResponse(await request(app).get("/silos/mio").set(conSilo(await login("camionero_uno"))), 403);
    });

    it("un pase que no existe no deja entrar a nadie", async () => {
        expectErrorResponse(await request(app).post("/silos/mio/ingresos").set(conSilo()).send({ codigo: "no-existe" }), 404);
    });

    it("validar un pase lo marca ingresado y no se puede validar dos veces", async () => {
        const estado = await request(app).get("/silos/mio").set(conSilo());
        const turno: Turno = estado.body.data.turnos.find((t: Turno) => t.estado === "ASIGNADO");

        const res = await request(app).post("/silos/mio/ingresos").set(conSilo()).send({ codigo: turno.qrToken });
        expectUpdated(res);
        expect(res.body.data.turno.estado).toBe("INGRESADO");
        // La portería recibe la comparación con lo estimado y el hueco definitivo.
        expect(res.body.data.comparacion.minutos).toBeTypeOf("number");
        expect(res.body.data.reubicado).toBeTypeOf("boolean");
        expect(res.body.data.llegada.hora).toMatch(/^\d{2}:\d{2}$/);
        expect(res.body.data).toHaveProperty("viaje");

        expectErrorResponse(await request(app).post("/silos/mio/ingresos").set(conSilo()).send({ codigo: turno.qrToken }), 409);
    });

    it("cerrar un día con turnos asignados no se permite", async () => {
        const estado = await request(app).get("/silos/mio").set(conSilo());
        const conTurnos: Turno = estado.body.data.turnos[0];
        const res = await request(app).put(`/silos/mio/dias/${conTurnos.fecha}`).set(conSilo()).send({ habilitado: false });
        expectErrorResponse(res, 409);
    });
});
