import { pgTable, integer, varchar, primaryKey } from "drizzle-orm/pg-core";
import { usersTable } from "../user/user.schema";
import { instante } from "../../db/columns";

// `user` es la cuenta del transporte dueño del chofer (PK compuesta, ver
// ARCHITECTURE.md); `cuenta` es el login propio del camionero, que sube
// sus documentos y ve su viaje.
export const choferesTable = pgTable(
    "choferes",
    {
        id: integer("id").generatedAlwaysAsIdentity().unique(),
        user: integer("user").notNull().references(() => usersTable.id),
        cuenta: integer("cuenta").notNull().unique().references(() => usersTable.id),
        nombre: varchar("nombre", { length: 60 }).notNull(),
        apellido: varchar("apellido", { length: 60 }).notNull(),
        dni: varchar("dni", { length: 8 }).notNull(),
        cuit: varchar("cuit", { length: 11 }).notNull(),
        deletedAt: instante("deleted_at")
    },
    (table) => [primaryKey({ columns: [table.id, table.user] })]
);
