import { eq } from "drizzle-orm";
import { Database } from "../src/db/client";
import {
    usersTable,
    transportesTable,
    choferesTable,
    vehiculosTable,
    viajesTable,
    viajeDestinosTable
} from "../src/db/schema";
import { UserService, User } from "../src/modules/user";
import { PASSWORD_SEED } from "./users.seeder";

const UNA_HORA_MS = 60 * 60 * 1000;

// Coordenadas aproximadas de la zona núcleo: alcanzan para que la ruta pase
// por caminos reales y el mapa tenga sentido en la demo.
const ORIGEN = { origenNombre: "Acopio Casilda", origenLat: -33.0442, origenLon: -61.1681 };
const DESTINOS = [
    { nombre: "Planta Arroyo Seco", lat: -33.1548, lon: -60.5085 },
    { nombre: "Terminal Timbúes", lat: -32.6684, lon: -60.7891 }
];

// Alta vía `register` para no duplicar el hasheo; el rol se ajusta después
// porque el registro público siempre crea cuentas de transporte.
async function crearCamionero(db: Database, userService: UserService): Promise<User> {
    const cuenta = await userService.register({
        username: "camionero_uno",
        email: "camionero_uno@example.com",
        password: PASSWORD_SEED
    });
    await db.update(usersTable).set({ role: "camionero" }).where(eq(usersTable.id, cuenta.id));
    return { ...cuenta, role: "camionero" };
}

export async function seedLogistica(db: Database, userService: UserService, transporte: User) {
    const camionero = await crearCamionero(db, userService);

    await db.insert(transportesTable).values({ user: transporte.id, razonSocial: "Transportes del Sur SRL", cuit: "30712345678" });

    const [chofer] = await db
        .insert(choferesTable)
        .values({ user: transporte.id, cuenta: camionero.id, nombre: "Juan", apellido: "Pérez", dni: "30123456", cuit: "20301234567" })
        .returning();

    const [vehiculo] = await db
        .insert(vehiculosTable)
        .values({ user: transporte.id, patenteTractor: "AE123CD", patenteAcoplado: "AF456GH" })
        .returning();

    const [viaje] = await db
        .insert(viajesTable)
        .values({
            user: transporte.id,
            chofer: chofer.id,
            vehiculo: vehiculo.id,
            ctg: "10123456789",
            ...ORIGEN,
            salidaPrevista: new Date(Date.now() + UNA_HORA_MS)
        })
        .returning();

    await db.insert(viajeDestinosTable).values(DESTINOS.map((destino, i) => ({ ...destino, viaje: viaje.id, orden: i + 1 })));

    return camionero;
}
