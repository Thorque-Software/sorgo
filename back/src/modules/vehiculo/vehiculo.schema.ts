import { pgTable, integer, varchar, primaryKey } from "drizzle-orm/pg-core";
import { usersTable } from "../user/user.schema";
import { instante } from "../../db/columns";

export const vehiculosTable = pgTable(
    "vehiculos",
    {
        id: integer("id").generatedAlwaysAsIdentity().unique(),
        user: integer("user").notNull().references(() => usersTable.id),
        patenteTractor: varchar("patente_tractor", { length: 7 }).notNull(),
        patenteAcoplado: varchar("patente_acoplado", { length: 7 }).notNull(),
        deletedAt: instante("deleted_at")
    },
    (table) => [primaryKey({ columns: [table.id, table.user] })]
);
