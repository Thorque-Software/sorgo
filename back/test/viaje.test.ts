import { describe, expect, it, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { join } from "path";
import * as dotenv from "dotenv";

dotenv.config({ path: join(__dirname, "../.env") });

import { asc } from "drizzle-orm";
import { db } from "../src/db/client";
import { viajeDestinosTable } from "../src/db/schema";
import { createContainer } from "../src/container";
import { createApp } from "../src/app";
import { PASSWORD_SEED } from "../seeders/users.seeder";
import { clavePaso, recorridoPendiente, siguientePaso } from "../src/modules/viaje/viaje.pasos";
import { expectErrorResponse, expectUpdated } from "./util";

const app = createApp(createContainer());

const login = async (username: string) => {
    const res = await request(app).post("/user/login").send({ username, password: PASSWORD_SEED });
    return res.body.token as string;
};

const origen = { nombre: "Origen", lat: 0, lon: 0 };
const parada = (id: number, estado: "pendiente" | "en_camino" | "llegado" | "completado") => ({
    id,
    estado,
    nombre: `Parada ${id}`,
    lat: id,
    lon: id
});

afterAll(() => {
    db.$client.end();
});

describe("pasos del viaje", () => {
    it("un viaje planificado empieza saliendo", () => {
        expect(siguientePaso("planificado", [parada(1, "pendiente")])).toEqual({ tipo: "salir" });
    });

    it("en camino se llega, y estando en el lugar se completa", () => {
        expect(clavePaso(siguientePaso("en_curso", [parada(1, "en_camino")])!)).toBe("llegar:1");
        expect(clavePaso(siguientePaso("en_curso", [parada(1, "llegado")])!)).toBe("completar:1");
        expect(clavePaso(siguientePaso("en_curso", [parada(1, "completado"), parada(2, "en_camino")])!)).toBe("llegar:2");
    });

    it("un viaje con todo completado no tiene más pasos", () => {
        expect(siguientePaso("en_curso", [parada(1, "completado")])).toBeNull();
        expect(siguientePaso("finalizado", [parada(1, "completado")])).toBeNull();
    });

    it("la ruta sale de la última parada cerrada o de donde está parado", () => {
        const yendo = recorridoPendiente(origen, [parada(1, "completado"), parada(2, "en_camino"), parada(3, "pendiente")]);
        expect(yendo?.partida.nombre).toBe("Parada 1");
        expect(yendo?.porRecorrer.map((d) => d.id)).toEqual([2, 3]);

        const parado = recorridoPendiente(origen, [parada(1, "llegado"), parada(2, "pendiente")]);
        expect(parado?.partida.nombre).toBe("Parada 1");
        expect(parado?.porRecorrer.map((d) => d.id)).toEqual([2]);

        expect(recorridoPendiente(origen, [parada(1, "en_camino")])?.partida.nombre).toBe("Origen");
    });
});

describe("POST /viajes/actual/avanzar", () => {
    let token: string;
    let destinos: number[];

    beforeAll(async () => {
        token = await login("camionero_uno");
        const filas = await db.select({ id: viajeDestinosTable.id }).from(viajeDestinosTable).orderBy(asc(viajeDestinosTable.id));
        destinos = filas.map((f) => f.id);
    });

    const avanzar = (paso: string, conToken = token) =>
        request(app).post("/viajes/actual/avanzar").set({ Authorization: `Bearer ${conToken}` }).send({ paso });

    it("un transporte no puede avanzar el viaje de un camionero", async () => {
        expectErrorResponse(await avanzar("salir", await login("usuario_uno")), 403);
    });

    it("una clave vieja no avanza el viaje", async () => {
        expectErrorResponse(await avanzar(`llegar:${destinos[0]}`), 409);
    });

    it("recorre el viaje parada por parada hasta terminarlo", async () => {
        expectUpdated(await avanzar("salir"));
        expectUpdated(await avanzar(`llegar:${destinos[0]}`));
        expectUpdated(await avanzar(`completar:${destinos[0]}`));
        expectUpdated(await avanzar(`llegar:${destinos[1]}`));

        const final = await avanzar(`completar:${destinos[1]}`);
        expectUpdated(final);
        expect(final.body.data.viajeFinalizado).toBe(true);
    });

    it("tocar dos veces el último paso no rompe nada", async () => {
        expectErrorResponse(await avanzar(`completar:${destinos[1]}`), 404);
    });
});
