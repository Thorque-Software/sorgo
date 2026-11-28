import { count, eq } from "drizzle-orm";
import { Database } from "../src/db/client";
import { silosTable, siloDiasTable } from "../src/db/schema";
import type { TurneroService } from "../src/modules/turnero";
import { enHoraArgentina } from "../src/lib/fechas";
import type { SeedUsers } from "./users.seeder";
import type { SeedMode } from "./types";

const DIA_MS = 24 * 60 * 60 * 1000;
const DIAS_CONFIGURADOS = 14;

// Las terminales a las que bajan los viajes del seed. Los nombres coinciden
// con los destinos de logistica.seeder.ts: así cada parada queda ligada a su silo.
const SILOS = [
    { codigo: "silo-puerto-san-martin", nombre: "Puerto General San Martín", lat: -32.7186, lon: -60.735 },
    { codigo: "silo-timbues", nombre: "Terminal Timbúes", lat: -32.6684, lon: -60.7891 },
    { codigo: "silo-rosario-sur", nombre: "Terminal Rosario Sur", lat: -33.0239, lon: -60.6172 },
    { codigo: "silo-san-lorenzo", nombre: "Terminal San Lorenzo", lat: -32.745, lon: -60.73 },
    { codigo: "silo-arroyo-seco", nombre: "Planta Arroyo Seco", lat: -33.1548, lon: -60.5085 }
];

// Camiones que llegan hoy a Puerto General San Martín sin pasar por la app:
// la portería los ve en la grilla junto con los de los viajes.
const TURNOS_DE_HOY = [
    { cpe: "10200000001", chofer: "Marta Gómez", patente: "AC 321 FG", grano: "Sorgo", etaMinutos: 90 },
    { cpe: "10200000002", chofer: "Raúl Benítez", patente: "AD 654 HJ", grano: "Sorgo", etaMinutos: 150 },
    { cpe: "10200000003", chofer: "Sergio Paz", patente: "AA 987 KL", grano: "Soja", etaMinutos: 200 },
    { cpe: "10200000004", chofer: "Lucía Ferreyra", patente: "AE 111 MN", grano: "Sorgo", etaMinutos: 240 }
] as const;

function diasDesdeHoy(): string[] {
    return Array.from({ length: DIAS_CONFIGURADOS }, (_, i) =>
        enHoraArgentina(new Date(Date.now() + i * DIA_MS)).fecha
    );
}

const esDomingo = (fecha: string) =>
    new Date(`${fecha}T12:00:00Z`).getUTCDay() === 0;

export async function seedTurnero(
    db: Database,
    users: SeedUsers,
    turnero: TurneroService,
    mode: SeedMode = "reset"
) {
    const porteria = users.silo_uno;
    const silosPorNombre = new Map<string, number>();
    const [inicial] = await db
        .select({ total: count() })
        .from(silosTable);
    const teniaSilos = inicial.total > 0;

    for (const [i, silo] of SILOS.entries()) {
        const [existing] = await db
            .select({ id: silosTable.id })
            .from(silosTable)
            .where(eq(silosTable.codigo, silo.codigo))
            .limit(1);

        if (existing) {
            if (mode === "append") {
                await db
                    .update(silosTable)
                    .set({
                        nombre: silo.nombre,
                        lat: silo.lat,
                        lon: silo.lon,
                        darsenasPorGrano: { Sorgo: [1, 2], Soja: [3] },
                        cuenta: i === 0 ? porteria.id : null
                    })
                    .where(eq(silosTable.id, existing.id));
            }
            silosPorNombre.set(silo.nombre, existing.id);
            continue;
        }

        const [fila] = await db
            .insert(silosTable)
            .values({
                ...silo,
                darsenasPorGrano: { Sorgo: [1, 2], Soja: [3] },
                cuenta: i === 0 ? porteria.id : null,
                // 5.000 t de capacidad y un stock distinto por silo, para que la
                // portería vea niveles reales y lo que suman los camiones.
                capacidadKg: 5_000_000,
                stockKg: 2_600_000 + i * 350_000
            })
            .returning({ id: silosTable.id });
        silosPorNombre.set(silo.nombre, fila.id);

        await db.insert(siloDiasTable).values(
            diasDesdeHoy().map((fecha) => ({
                silo: fila.id,
                fecha,
                habilitado: !esDomingo(fecha),
                apertura: "06:00",
                cierre: "22:00",
                cupoMaximo: 2,
                darsenas: [1, 2, 3]
            }))
        );
    }

    // En append, si ya había silos no se reasignan los turnos manuales: el
    // objetivo es no duplicar turnos de una base que ya está en uso.
    if (!teniaSilos) {
        const ahora = enHoraArgentina(new Date());
        for (const camion of TURNOS_DE_HOY) {
            await turnero.asignarManual(porteria.id, {
                ...camion,
                ocrHabilitado: true,
                fechaCPE: ahora.fecha,
                horaSalidaCPE: ahora.hora
            });
        }
    }

    return { porteria, silosPorNombre };
}
