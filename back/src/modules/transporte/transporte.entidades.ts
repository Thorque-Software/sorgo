import { and, eq, isNull } from "drizzle-orm";
import { Database } from "../../db/client";
import { choferesTable } from "../chofer/chofer.schema";
import { vehiculosTable } from "../vehiculo/vehiculo.schema";
import { viajesTable } from "../viaje/viaje.schema";

// Las tablas de lo que puede tener legajo, todas con `user` = la empresa dueña.
const TABLAS = {
    driver: choferesTable,
    vehicle: vehiculosTable,
    trip: viajesTable
} as const;

// Lo usa documentos para no aceptar un legajo colgado de un camionero, camión
// o viaje de otra empresa. "carrier" y "legajo" no apuntan a una fila propia.
export function createVerificadorDeEntidades({ db }: { db: Database }) {
    const esDeLaEmpresa = async (empresa: number, entityType: string, entityId: number) => {
        const tabla = TABLAS[entityType as keyof typeof TABLAS];
        if (!tabla) return true;

        const filas = await db
            .select({ id: tabla.id })
            .from(tabla)
            .where(and(eq(tabla.id, entityId), eq(tabla.user, empresa), isNull(tabla.deletedAt)))
            .limit(1);
        return filas.length > 0;
    };

    return { esDeLaEmpresa };
}
