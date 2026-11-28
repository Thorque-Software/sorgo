import { describe, expect, it, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { join } from "path";
import * as dotenv from "dotenv";

dotenv.config({ path: join(__dirname, "../.env") });

import { sql } from "drizzle-orm";
import { db } from "../src/db/client";
import { createContainer } from "../src/container";
import { createApp } from "../src/app";
import { PASSWORD_SEED } from "../seeders/users.seeder";
import { clavePaso, recorridoPendiente, siguientePaso } from "../src/modules/viaje/viaje.pasos";
import { expectErrorResponse, expectUpdated } from "./util";

const app = createApp(createContainer());

const login = async (email: string) => {
    const res = await request(app).post("/user/login").send({ email, password: PASSWORD_SEED });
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

type ResumenDeViaje = { id: number; estado: string; destinos: { id: number }[] };

describe("viajes del camionero", () => {
    let token: string;
    let viajes: ResumenDeViaje[];

    beforeAll(async () => {
        token = await login("camionero_uno@example.com");
        const res = await request(app).get("/viajes").set({ Authorization: `Bearer ${token}` });
        viajes = res.body.data;
    });

    const avanzar = (viaje: number, paso: string, conToken = token) =>
        request(app).post(`/viajes/${viaje}/avanzar`).set({ Authorization: `Bearer ${conToken}` }).send({ paso });

    const delEstado = (estado: string) => viajes.filter((v) => v.estado === estado);

    it("la lista trae primero el viaje en curso, después los próximos y al final los terminados", () => {
        expect(viajes.map((v) => v.estado)).toEqual(["en_curso", "planificado", "planificado", "planificado", "finalizado", "finalizado"]);
    });

    it("un transporte no puede ver ni avanzar viajes de camioneros", async () => {
        const transporte = await login("usuario_uno@example.com");
        expectErrorResponse(await request(app).get("/viajes").set({ Authorization: `Bearer ${transporte}` }), 403);
        expectErrorResponse(await avanzar(viajes[0].id, "salir", transporte), 403);
    });

    it("un viaje que no es suyo no existe para el camionero", async () => {
        expectErrorResponse(await avanzar(99999, "salir"), 404);
    });

    it("no puede salir con otro viaje mientras tiene uno en curso", async () => {
        expectErrorResponse(await avanzar(delEstado("planificado")[0].id, "salir"), 400);
    });

    it("una clave vieja no avanza el viaje", async () => {
        const [enCurso] = delEstado("en_curso");
        expectErrorResponse(await avanzar(enCurso.id, `completar:${enCurso.destinos[0].id}`), 409);
    });

    it("recorre el viaje en curso parada por parada hasta terminarlo", async () => {
        const [{ id, destinos }] = delEstado("en_curso");
        const stockDelPrimerSilo = async () => {
            const { rows } = await db.execute<{ stock: number; kg: number }>(
                sql`select s.stock_kg as stock, d.kg_a_descargar as kg from viaje_destinos d join silos s on s.id = d.silo where d.id = ${destinos[0].id}`
            );
            return rows[0];
        };
        const antes = await stockDelPrimerSilo();

        expectUpdated(await avanzar(id, `llegar:${destinos[0].id}`));
        expectUpdated(await avanzar(id, `completar:${destinos[0].id}`));
        // Terminar de descargar pasa los kilos de la parada al stock del silo.
        expect((await stockDelPrimerSilo()).stock).toBe(antes.stock + antes.kg);
        expectUpdated(await avanzar(id, `llegar:${destinos[1].id}`));

        const final = await avanzar(id, `completar:${destinos[1].id}`);
        expectUpdated(final);
        expect(final.body.data.viajeFinalizado).toBe(true);
    });

    it("tocar dos veces el último paso no rompe nada", async () => {
        const [{ id, destinos }] = delEstado("en_curso");
        expectErrorResponse(await avanzar(id, `completar:${destinos[1].id}`), 400);
    });

    it("terminado el viaje en curso, puede salir con el próximo", async () => {
        expectUpdated(await avanzar(delEstado("planificado")[0].id, "salir"));
    });
});
