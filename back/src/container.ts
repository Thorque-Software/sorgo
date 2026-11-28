import { db } from "./db/client";
import { env } from "./env";
import { createOcrReaderFromEnv } from "./lib/ocr";
import { createLocalDocumentStorage } from "./lib/storage/local";
import { createDocumentsModule } from "./modules/documents";
import { createUserModule } from "./modules/user";

export function createContainer() {
    const user = createUserModule({ db });
    const documents = createDocumentsModule({
        db,
        reader: createOcrReaderFromEnv(),
        storage: createLocalDocumentStorage({
            baseDir: env.DOCUMENTS_DIR
        })
    });

    return { user, documents };
}

export type Container = ReturnType<typeof createContainer>;

export const container = createContainer();
