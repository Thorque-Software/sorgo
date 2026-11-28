import type { DocumentsRepository } from "./documents.repository";
import { documentBatchStatuses } from "./documents.schema";
import type {
    DocumentsLogger,
    DocumentsService
} from "./documents.service";

const pageSize = 5;
const staleQueueMs = 10 * 60 * 1000;
const staleProcessingMs = 15 * 60 * 1000;

/**
 * Cola mínima del onebox: un tick cada 30 segundos, sin solaparse. Un upload
 * dispara su propio procesamiento; este barrido levanta lo que quedó pendiente
 * si el proceso se reinició.
 */
export function createDocumentsQueue({
    repository,
    service,
    logger
}: {
    repository: Pick<DocumentsRepository, "findQueued" | "failStale">;
    service: Pick<DocumentsService, "processQueued">;
    logger: DocumentsLogger;
}) {
    let running = false;
    let timer: ReturnType<typeof setInterval> | null = null;

    const expireStale = async () => {
        const now = Date.now();
        const queued = await repository.failStale(
            documentBatchStatuses.queue,
            new Date(now - staleQueueMs),
            "Tiempo de espera en cola excedido"
        );
        const processing = await repository.failStale(
            documentBatchStatuses.processing,
            new Date(now - staleProcessingMs),
            "Tiempo de procesamiento excedido"
        );
        const expired = [...queued, ...processing];
        if (expired.length > 0) {
            logger.warn(`[documents] ${expired.length} carga(s) expirada(s)`);
        }
    };

    const run = async () => {
        if (running) return;
        running = true;
        try {
            await expireStale();
            for (const { id } of await repository.findQueued(pageSize)) {
                await service.processQueued(id);
            }
        } catch (error) {
            logger.error("[documents] error en la cola", error);
        } finally {
            running = false;
        }
    };

    const start = () => {
        if (timer) return;
        timer = setInterval(() => void run(), 30_000);
        timer.unref();
        void run();
    };

    const stop = () => {
        if (!timer) return;
        clearInterval(timer);
        timer = null;
    };

    return { run, start, stop };
}

export type DocumentsQueue = ReturnType<typeof createDocumentsQueue>;
