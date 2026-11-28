import { FilterMap } from "bradb";
import { eq } from "drizzle-orm";
import { choferesTable } from "./chofer.schema";
import { choferValidator } from "./chofer.validator";

// `user` es la empresa dueña: todo listado de la empresa se filtra por acá.
export const choferFilterMap: FilterMap<typeof choferValidator.filter> = {
    user: (val) => eq(choferesTable.user, val)
};
