import { pgTable, integer, varchar, timestamp } from "drizzle-orm/pg-core";
import { usersTable } from "../user/user.schema";

// Una cuenta de usuario con rol `transporte` representa a una sola empresa.
export const transportesTable = pgTable("transportes", {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    user: integer("user").notNull().unique().references(() => usersTable.id),
    razonSocial: varchar("razon_social", { length: 120 }).notNull(),
    cuit: varchar("cuit", { length: 11 }).notNull().unique(),
    deletedAt: timestamp("deleted_at")
});
