import { eq } from "drizzle-orm";
import { Database } from "../src/db/client";
import { usersTable, silosTable, siloDiasTable } from "../src/db/schema";
import { UserService, User } from "../src/modules/user";
import { TurneroService } from "../src/modules/turnero";
import { enHoraArgentina } from "../src/lib/fechas";
import { PASSWORD_SEED } from "./users.seeder";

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
    return Array.from({ length: DIAS_CONFIGURADOS }, (_, i) => enHoraArgentina(new Date(Date.now() + i * DIA_MS)).fecha);
}

const esDomingo = (fecha: string) => new Date(`${fecha}T12:00:00Z`).getUTCDay() === 0;

async function crearPorteria(db: Database, userService: UserService): Promise<User> {
    const cuenta = await userService.register({ username: "silo_uno", email: "silo_uno@example.com", password: PASSWORD_SEED });
    await db.update(usersTable).set({ role: "silo" }).where(eq(usersTable.id, cuenta.id));
    return { ...cuenta, role: "silo" };
}

export async function seedTurnero(db: Database, userService: UserService, turnero: TurneroService) {
    const porteria = await crearPorteria(db, userService);
    const silosPorNombre = new Map<string, number>();

    for (const [i, silo] of SILOS.entries()) {
        const [fila] = await db
            .insert(silosTable)
            .values({ ...silo, darsenasPorGrano: { Sorgo: [1, 2], Soja: [3] }, cuenta: i === 0 ? porteria.id : null })
            .returning();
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

    const ahora = enHoraArgentina(new Date());
    for (const camion of TURNOS_DE_HOY) {
        await turnero.asignarManual(porteria.id, { ...camion, ocrHabilitado: true, fechaCPE: ahora.fecha, horaSalidaCPE: ahora.hora });
    }

    return { porteria, silosPorNombre };
}
