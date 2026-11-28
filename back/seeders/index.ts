import { db } from "../src/db/client";
import { createUserModule } from "../src/modules/user";
import { createTurneroModule } from "../src/modules/turnero";
import { resetSeedData } from "./reset";
import { seedUsers, PASSWORD_SEED } from "./users.seeder";
import { seedTurnero } from "./turnero.seeder";
import { seedLogistica } from "./logistica.seeder";
import { seedDocumentos } from "./documentos.seeder";
import type { SeedMode } from "./types";

const nodeEnv = (process.env.NODE_ENV ?? "dev").toLowerCase();
const isProd = nodeEnv === "prod" || nodeEnv === "production";
const forceReset = process.env.SEED_RESET === "true";
const shouldReset = !isProd || forceReset;
const mode: SeedMode = shouldReset ? "reset" : "append";

async function main(): Promise<void> {
    if (isProd && forceReset) {
        console.warn(
            "SEED_RESET=true en producción: se van a borrar las tablas del seed."
        );
    }

    if (shouldReset) {
        await resetSeedData();
    } else {
        console.log(
            "Seed en modo append: agrega lo que falta sin borrar datos existentes."
        );
    }

    const userModule = createUserModule({ db });
    const turneroModule = createTurneroModule({ db });
    const users = await seedUsers(db, userModule.service, mode);
    const { silosPorNombre } = await seedTurnero(
        db,
        users,
        turneroModule.service,
        mode
    );
    const logistica = await seedLogistica(
        db,
        users,
        silosPorNombre,
        mode
    );
    await seedDocumentos(db, users, logistica);

    const todos = Object.values(users);
    console.log(
        `Seed listo: ${todos.length} usuarios, password de todos: "${PASSWORD_SEED}"`
    );
    console.log(
        `  transporte(s): ${Object.keys(logistica.transportes).join(", ")}`
    );
    console.log(`  chofer(es): ${Object.keys(logistica.choferes).join(", ")}`);
    console.log(`  vehículo(s): ${Object.keys(logistica.vehiculos).join(", ")}`);
    console.log(`  viaje(s): ${Object.values(logistica.viajes).length}`);
    console.log(`  silo(s): ${silosPorNombre.size}`);
    console.log("  documentos, cargas OCR y legajo de ejemplo cargados.");
    for (const user of todos) {
        console.log(`  - ${user.username} (${user.role})`);
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("Error corriendo los seeders:", error);
        process.exit(1);
    });
