import { timestamp } from "drizzle-orm/pg-core";

// Toda fecha con hora va con zona horaria: un `timestamp` sin zona se lee
// como UTC en el back pero se escribe en hora local desde psql o pgAdmin, y
// el horario de un viaje se corre 3 horas sin que nadie lo note.
export const instante = (nombre: string) => timestamp(nombre, { withTimezone: true });
