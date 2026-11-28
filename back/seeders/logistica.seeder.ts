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

const HORA_MS = 60 * 60 * 1000;
const enHoras = (horas: number) => new Date(Date.now() + horas * HORA_MS);

type Lugar = { nombre: string; lat: number; lon: number };

// Coordenadas aproximadas de la zona núcleo: alcanzan para que las rutas
// pasen por caminos reales y el mapa tenga sentido en la demo.
const LUGARES = {
    pergamino: { nombre: "Acopio Pergamino", lat: -33.8895, lon: -60.5736 },
    casilda: { nombre: "Acopio Casilda", lat: -33.0442, lon: -61.1681 },
    venadoTuerto: { nombre: "Acopio Venado Tuerto", lat: -33.7456, lon: -61.9688 },
    marcosJuarez: { nombre: "Acopio Marcos Juárez", lat: -32.6978, lon: -62.1067 },
    canadaDeGomez: { nombre: "Acopio Cañada de Gómez", lat: -32.8165, lon: -61.3947 },
    rafaela: { nombre: "Acopio Rafaela", lat: -31.2503, lon: -61.4867 },
    puertoSanMartin: { nombre: "Puerto General San Martín", lat: -32.7186, lon: -60.735 },
    timbues: { nombre: "Terminal Timbúes", lat: -32.6684, lon: -60.7891 },
    arroyoSeco: { nombre: "Planta Arroyo Seco", lat: -33.1548, lon: -60.5085 },
    rosarioSur: { nombre: "Terminal Rosario Sur", lat: -33.0239, lon: -60.6172 },
    sanLorenzo: { nombre: "Terminal San Lorenzo", lat: -32.745, lon: -60.73 }
} satisfies Record<string, Lugar>;

type PlanDeViaje = {
    ctg: string;
    origen: Lugar;
    destinos: Lugar[];
    salidaEnHoras: number;
    estado: "planificado" | "en_curso" | "finalizado";
};

// Uno en curso, tres próximos y dos terminados: cubre todos los estados que
// muestra la lista del camionero.
const VIAJES: PlanDeViaje[] = [
    { ctg: "10198765432", origen: LUGARES.pergamino, destinos: [LUGARES.puertoSanMartin, LUGARES.timbues], salidaEnHoras: -0.5, estado: "en_curso" },
    { ctg: "10123456789", origen: LUGARES.casilda, destinos: [LUGARES.arroyoSeco, LUGARES.timbues], salidaEnHoras: 18, estado: "planificado" },
    { ctg: "10155501234", origen: LUGARES.venadoTuerto, destinos: [LUGARES.rosarioSur], salidaEnHoras: 44, estado: "planificado" },
    { ctg: "10166602345", origen: LUGARES.marcosJuarez, destinos: [LUGARES.timbues], salidaEnHoras: 68, estado: "planificado" },
    { ctg: "10177703456", origen: LUGARES.canadaDeGomez, destinos: [LUGARES.sanLorenzo], salidaEnHoras: -26, estado: "finalizado" },
    { ctg: "10188804567", origen: LUGARES.rafaela, destinos: [LUGARES.timbues, LUGARES.puertoSanMartin], salidaEnHoras: -74, estado: "finalizado" }
];

// Los viajes terminados necesitan horas reales de llegada y descarga: se
// inventan a intervalos fijos desde la salida.
function estadoDeDestino(plan: PlanDeViaje, orden: number) {
    if (plan.estado === "planificado") return { estado: "pendiente" as const };
    if (plan.estado === "en_curso") return { estado: orden === 1 ? ("en_camino" as const) : ("pendiente" as const) };

    const llegada = enHoras(plan.salidaEnHoras + 2 * orden);
    return { estado: "completado" as const, llegadaReal: llegada, completadoEn: new Date(llegada.getTime() + 0.75 * HORA_MS) };
}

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

export async function seedLogistica(db: Database, userService: UserService, transporte: User, silosPorNombre: Map<string, number>) {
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

    for (const plan of VIAJES) {
        const salida = enHoras(plan.salidaEnHoras);
        const [viaje] = await db
            .insert(viajesTable)
            .values({
                user: transporte.id,
                chofer: chofer.id,
                vehiculo: vehiculo.id,
                ctg: plan.ctg,
                estado: plan.estado,
                origenNombre: plan.origen.nombre,
                origenLat: plan.origen.lat,
                origenLon: plan.origen.lon,
                salidaPrevista: salida,
                salidaReal: plan.estado === "planificado" ? null : salida
            })
            .returning();

        await db.insert(viajeDestinosTable).values(
            plan.destinos.map((destino, i) => ({
                ...destino,
                viaje: viaje.id,
                orden: i + 1,
                silo: silosPorNombre.get(destino.nombre) ?? null,
                ...estadoDeDestino(plan, i + 1)
            }))
        );
    }

    return camionero;
}
