import { and, eq } from "drizzle-orm";
import { Database } from "../src/db/client";
import {
    transportesTable,
    choferesTable,
    vehiculosTable,
    viajesTable,
    viajeDestinosTable
} from "../src/db/schema";
import type { SeedUsers } from "./users.seeder";
import type { SeedMode } from "./types";

const HORA_MS = 60 * 60 * 1000;
const enHoras = (horas: number) => new Date(Date.now() + horas * HORA_MS);

// Un semi cargado lleva unos 30.000 kg; con varias paradas la carga se
// reparte en partes iguales entre los silos.
const CARGA_POR_VIAJE_KG = 30_000;
const kgPorParada = (paradas: number) => Math.round(CARGA_POR_VIAJE_KG / paradas);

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

type TransporteSeed = {
    key: string;
    user: string;
    razonSocial: string;
    cuit: string;
};

const TRANSPORTES: TransporteSeed[] = [
    {
        key: "sur",
        user: "usuario_uno",
        razonSocial: "Transportes del Sur SRL",
        cuit: "30712345671"
    },
    {
        key: "pampa",
        user: "usuario_dos",
        razonSocial: "Logística La Pampa S.A.",
        cuit: "30765432109"
    }
];

type ChoferSeed = {
    key: string;
    user: string;
    cuenta: string;
    nombre: string;
    apellido: string;
    dni: string;
    cuit: string;
};

const CHOFERES: ChoferSeed[] = [
    {
        key: "juan",
        user: "usuario_uno",
        cuenta: "camionero_uno",
        nombre: "Juan",
        apellido: "Pérez",
        dni: "30123456",
        cuit: "20301234563"
    },
    {
        key: "maria",
        user: "usuario_dos",
        cuenta: "camionero_dos",
        nombre: "María",
        apellido: "Gómez",
        dni: "27888999",
        cuit: "27278889993"
    },
    {
        key: "carlos",
        user: "usuario_uno",
        cuenta: "camionero_tres",
        nombre: "Carlos",
        apellido: "Ferreyra",
        dni: "33444555",
        cuit: "20334445551"
    }
];

type VehiculoSeed = {
    key: string;
    user: string;
    patenteTractor: string;
    patenteAcoplado: string;
};

const VEHICULOS: VehiculoSeed[] = [
    {
        key: "sur-1",
        user: "usuario_uno",
        patenteTractor: "AE123CD",
        patenteAcoplado: "AF456GH"
    },
    {
        key: "sur-2",
        user: "usuario_uno",
        patenteTractor: "AB123CD",
        patenteAcoplado: "AC456DE"
    },
    {
        key: "pampa-1",
        user: "usuario_dos",
        patenteTractor: "AA777BB",
        patenteAcoplado: "AD888CC"
    }
];

type EstadoViaje = "planificado" | "en_curso" | "finalizado" | "cancelado";

type PlanDeViaje = {
    key: string;
    ctg: string;
    user: string;
    chofer: string;
    vehiculo: string;
    origen: Lugar;
    destinos: Lugar[];
    distanciasKm: number[];
    salidaEnHoras: number;
    estado: EstadoViaje;
};

// Los seis primeros son los de `camionero_uno`: la lista y los estados que
// usan los tests de viajes. El resto cubre los otros camioneros, los cuatro
// estados y más de un transporte.
const VIAJES: PlanDeViaje[] = [
    {
        key: "juan-1",
        ctg: "10198765432",
        user: "usuario_uno",
        chofer: "juan",
        vehiculo: "sur-1",
        origen: LUGARES.pergamino,
        destinos: [LUGARES.puertoSanMartin, LUGARES.timbues],
        distanciasKm: [120, 35],
        salidaEnHoras: -0.5,
        estado: "en_curso"
    },
    {
        key: "juan-2",
        ctg: "10123456789",
        user: "usuario_uno",
        chofer: "juan",
        vehiculo: "sur-1",
        origen: LUGARES.casilda,
        destinos: [LUGARES.arroyoSeco, LUGARES.timbues],
        distanciasKm: [80, 45],
        salidaEnHoras: 18,
        estado: "planificado"
    },
    {
        key: "juan-3",
        ctg: "10155501234",
        user: "usuario_uno",
        chofer: "juan",
        vehiculo: "sur-1",
        origen: LUGARES.venadoTuerto,
        destinos: [LUGARES.rosarioSur],
        distanciasKm: [180],
        salidaEnHoras: 44,
        estado: "planificado"
    },
    {
        key: "juan-4",
        ctg: "10166602345",
        user: "usuario_uno",
        chofer: "juan",
        vehiculo: "sur-1",
        origen: LUGARES.marcosJuarez,
        destinos: [LUGARES.timbues],
        distanciasKm: [250],
        salidaEnHoras: 68,
        estado: "planificado"
    },
    {
        key: "juan-5",
        ctg: "10177703456",
        user: "usuario_uno",
        chofer: "juan",
        vehiculo: "sur-1",
        origen: LUGARES.canadaDeGomez,
        destinos: [LUGARES.sanLorenzo],
        distanciasKm: [110],
        salidaEnHoras: -26,
        estado: "finalizado"
    },
    {
        key: "juan-6",
        ctg: "10188804567",
        user: "usuario_uno",
        chofer: "juan",
        vehiculo: "sur-1",
        origen: LUGARES.rafaela,
        destinos: [LUGARES.timbues, LUGARES.puertoSanMartin],
        distanciasKm: [230, 25],
        salidaEnHoras: -74,
        estado: "finalizado"
    },
    {
        key: "maria-1",
        ctg: "10211112222",
        user: "usuario_dos",
        chofer: "maria",
        vehiculo: "pampa-1",
        origen: LUGARES.pergamino,
        destinos: [LUGARES.timbues],
        distanciasKm: [130],
        salidaEnHoras: 6,
        estado: "planificado"
    },
    {
        key: "maria-2",
        ctg: "10222223333",
        user: "usuario_dos",
        chofer: "maria",
        vehiculo: "pampa-1",
        origen: LUGARES.casilda,
        destinos: [LUGARES.puertoSanMartin],
        distanciasKm: [95],
        salidaEnHoras: -2,
        estado: "en_curso"
    },
    {
        key: "maria-3",
        ctg: "10233334444",
        user: "usuario_dos",
        chofer: "maria",
        vehiculo: "pampa-1",
        origen: LUGARES.venadoTuerto,
        destinos: [LUGARES.rosarioSur],
        distanciasKm: [180],
        salidaEnHoras: -50,
        estado: "finalizado"
    },
    {
        key: "maria-4",
        ctg: "10244445555",
        user: "usuario_dos",
        chofer: "maria",
        vehiculo: "pampa-1",
        origen: LUGARES.marcosJuarez,
        destinos: [LUGARES.timbues],
        distanciasKm: [250],
        salidaEnHoras: 30,
        estado: "cancelado"
    },
    {
        key: "carlos-1",
        ctg: "10255556666",
        user: "usuario_uno",
        chofer: "carlos",
        vehiculo: "sur-2",
        origen: LUGARES.rafaela,
        destinos: [LUGARES.timbues],
        distanciasKm: [230],
        salidaEnHoras: 12,
        estado: "planificado"
    },
    {
        key: "carlos-2",
        ctg: "10266667777",
        user: "usuario_uno",
        chofer: "carlos",
        vehiculo: "sur-2",
        origen: LUGARES.canadaDeGomez,
        destinos: [LUGARES.sanLorenzo],
        distanciasKm: [110],
        salidaEnHoras: -96,
        estado: "finalizado"
    }
];

type Grano = "Sorgo" | "Soja" | "Maiz" | "Trigo";

const GRANO_POR_VIAJE: Record<string, Grano> = {
    "juan-1": "Soja",
    "juan-2": "Soja",
    "juan-3": "Maiz",
    "juan-4": "Trigo",
    "juan-5": "Sorgo",
    "juan-6": "Soja",
    "maria-1": "Maiz",
    "maria-2": "Maiz",
    "maria-3": "Maiz",
    "maria-4": "Trigo",
    "carlos-1": "Trigo",
    "carlos-2": "Trigo"
};

const KM_POR_HORA = 55;
const DEMORA_TRANSITO = 0.1;

type Tramo = {
    distanciaMetros: number;
    duracionSegundos: number;
    demoraTransitoSegundos: number;
    llegada: Date;
};

function tramo(km: number, salida: Date, acumuladoSegundos: number): Tramo {
    const duracionSegundos = Math.round((km / KM_POR_HORA) * 3600);
    const demoraTransitoSegundos = Math.round(duracionSegundos * DEMORA_TRANSITO);
    const llegada = new Date(
        salida.getTime() +
            (acumuladoSegundos + duracionSegundos + demoraTransitoSegundos) *
                1000
    );
    return {
        distanciaMetros: Math.round(km * 1000),
        duracionSegundos,
        demoraTransitoSegundos,
        llegada
    };
}

function estadoDeDestino(
    plan: PlanDeViaje,
    orden: number,
    tramoActual: Tramo
) {
    if (plan.estado === "cancelado") {
        return { estado: "pendiente" as const, llegadaEstimada: null };
    }

    if (plan.estado === "planificado") {
        return {
            estado: "pendiente" as const,
            llegadaEstimada: tramoActual.llegada
        };
    }

    if (plan.estado === "en_curso") {
        return {
            estado: orden === 1 ? ("en_camino" as const) : ("pendiente" as const),
            llegadaEstimada: tramoActual.llegada
        };
    }

    const llegadaReal = new Date(tramoActual.llegada.getTime() + 20 * 60 * 1000);
    return {
        estado: "completado" as const,
        llegadaEstimada: tramoActual.llegada,
        llegadaReal,
        completadoEn: new Date(llegadaReal.getTime() + 45 * 60 * 1000)
    };
}

export type LogisticaSeed = {
    transportes: Record<string, number>;
    choferes: Record<string, number>;
    vehiculos: Record<string, number>;
    viajes: Record<string, number>;
};

export async function seedLogistica(
    db: Database,
    users: SeedUsers,
    silosPorNombre: Map<string, number>,
    mode: SeedMode = "reset"
): Promise<LogisticaSeed> {
    const transportes: Record<string, number> = {};
    const choferes: Record<string, number> = {};
    const vehiculos: Record<string, number> = {};
    const viajes: Record<string, number> = {};

    for (const transporte of TRANSPORTES) {
        const [existing] = await db
            .select({ id: transportesTable.id })
            .from(transportesTable)
            .where(eq(transportesTable.user, users[transporte.user].id))
            .limit(1);

        if (existing) {
            if (mode === "append") {
                await db
                    .update(transportesTable)
                    .set({
                        razonSocial: transporte.razonSocial,
                        cuit: transporte.cuit
                    })
                    .where(eq(transportesTable.id, existing.id));
            }
            transportes[transporte.key] = existing.id;
            continue;
        }

        const [row] = await db
            .insert(transportesTable)
            .values({
                user: users[transporte.user].id,
                razonSocial: transporte.razonSocial,
                cuit: transporte.cuit
            })
            .returning({ id: transportesTable.id });
        transportes[transporte.key] = row.id;
    }

    for (const chofer of CHOFERES) {
        const cuenta = users[chofer.cuenta].id;
        const [existing] = await db
            .select({ id: choferesTable.id })
            .from(choferesTable)
            .where(eq(choferesTable.cuenta, cuenta))
            .limit(1);

        if (existing) {
            if (mode === "append") {
                await db
                    .update(choferesTable)
                    .set({
                        user: users[chofer.user].id,
                        nombre: chofer.nombre,
                        apellido: chofer.apellido,
                        dni: chofer.dni,
                        cuit: chofer.cuit
                    })
                    .where(eq(choferesTable.id, existing.id));
            }
            choferes[chofer.key] = existing.id;
            continue;
        }

        const [row] = await db
            .insert(choferesTable)
            .values({
                user: users[chofer.user].id,
                cuenta,
                nombre: chofer.nombre,
                apellido: chofer.apellido,
                dni: chofer.dni,
                cuit: chofer.cuit
            })
            .returning({ id: choferesTable.id });
        choferes[chofer.key] = row.id;
    }

    for (const vehiculo of VEHICULOS) {
        const user = users[vehiculo.user].id;
        const [existing] = await db
            .select({ id: vehiculosTable.id })
            .from(vehiculosTable)
            .where(
                and(
                    eq(vehiculosTable.user, user),
                    eq(vehiculosTable.patenteTractor, vehiculo.patenteTractor)
                )
            )
            .limit(1);

        if (existing) {
            if (mode === "append") {
                await db
                    .update(vehiculosTable)
                    .set({ patenteAcoplado: vehiculo.patenteAcoplado })
                    .where(eq(vehiculosTable.id, existing.id));
            }
            vehiculos[vehiculo.key] = existing.id;
            continue;
        }

        const [row] = await db
            .insert(vehiculosTable)
            .values({
                user,
                patenteTractor: vehiculo.patenteTractor,
                patenteAcoplado: vehiculo.patenteAcoplado
            })
            .returning({ id: vehiculosTable.id });
        vehiculos[vehiculo.key] = row.id;
    }

    for (const plan of VIAJES) {
        const user = users[plan.user].id;
        const [existing] = await db
            .select({ id: viajesTable.id })
            .from(viajesTable)
            .where(
                and(
                    eq(viajesTable.user, user),
                    eq(viajesTable.ctg, plan.ctg)
                )
            )
            .limit(1);

        if (existing) {
            await db
                .update(viajesTable)
                .set({ grano: GRANO_POR_VIAJE[plan.key] ?? "Sorgo" })
                .where(eq(viajesTable.id, existing.id));

            for (const [index, destino] of plan.destinos.entries()) {
                await db
                    .update(viajeDestinosTable)
                    .set({
                        silo: silosPorNombre.get(destino.nombre) ?? null,
                        kgADescargar: kgPorParada(plan.destinos.length)
                    })
                    .where(
                        and(
                            eq(viajeDestinosTable.viaje, existing.id),
                            eq(viajeDestinosTable.orden, index + 1)
                        )
                    );
            }

            viajes[plan.key] = existing.id;
            continue;
        }

        const salida = enHoras(plan.salidaEnHoras);
        const totales = plan.distanciasKm.reduce(
            (acc, km) => {
                const actual = tramo(km, salida, acc.duracionSegundos);
                return {
                    distanciaMetros:
                        acc.distanciaMetros + actual.distanciaMetros,
                    duracionSegundos:
                        acc.duracionSegundos + actual.duracionSegundos,
                    demoraTransitoSegundos:
                        acc.demoraTransitoSegundos +
                        actual.demoraTransitoSegundos
                };
            },
            {
                distanciaMetros: 0,
                duracionSegundos: 0,
                demoraTransitoSegundos: 0
            }
        );

        const [viaje] = await db
            .insert(viajesTable)
            .values({
                user,
                chofer: choferes[plan.chofer],
                vehiculo: vehiculos[plan.vehiculo],
                ctg: plan.ctg,
                grano: GRANO_POR_VIAJE[plan.key] ?? "Sorgo",
                estado: plan.estado,
                origenNombre: plan.origen.nombre,
                origenLat: plan.origen.lat,
                origenLon: plan.origen.lon,
                salidaPrevista: salida,
                salidaReal:
                    plan.estado === "planificado" || plan.estado === "cancelado"
                        ? null
                        : salida,
                distanciaMetros: totales.distanciaMetros,
                duracionSegundos: totales.duracionSegundos,
                demoraTransitoSegundos: totales.demoraTransitoSegundos
            })
            .returning({ id: viajesTable.id });
        viajes[plan.key] = viaje.id;

        let acumuladoSegundos = 0;
        const destinos = plan.destinos.map((destino, index) => {
            const km = plan.distanciasKm[index];
            const actual = tramo(km, salida, acumuladoSegundos);
            acumuladoSegundos +=
                actual.duracionSegundos + actual.demoraTransitoSegundos;

            return {
                ...destino,
                viaje: viaje.id,
                orden: index + 1,
                silo: silosPorNombre.get(destino.nombre) ?? null,
                kgADescargar: kgPorParada(plan.destinos.length),
                distanciaMetros: actual.distanciaMetros,
                duracionSegundos: actual.duracionSegundos,
                demoraTransitoSegundos: actual.demoraTransitoSegundos,
                ...estadoDeDestino(plan, index + 1, actual)
            };
        });

        await db.insert(viajeDestinosTable).values(destinos);
    }

    return { transportes, choferes, vehiculos, viajes };
}
