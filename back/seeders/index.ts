import { db } from "../src/db/client";
import { createUserModule } from "../src/modules/user";
import { resetSeedData } from "./reset";
import { seedUsers, PASSWORD_SEED } from "./users.seeder";
import { seedLogistica } from "./logistica.seeder";

async function main(): Promise<void> {
    await resetSeedData();

    const user = createUserModule({ db });
    const users = await seedUsers(user.service);
    const camionero = await seedLogistica(db, user.service, users[0]);
    const todos = [...users, camionero];

    console.log(`Seed listo: ${todos.length} usuarios, password de todos: "${PASSWORD_SEED}"`);
    for (const u of todos) {
        console.log(`  - ${u.username} (${u.role})`);
    }
}

main()
    .then(() => process.exit(0))
    .catch((err) => {
        console.error("Error corriendo los seeders:", err);
        process.exit(1);
    });
