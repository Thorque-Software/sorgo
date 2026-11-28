import { useCallback, useState } from "react";
import { useConfirm } from "../../notifications/ConfirmProvider";
import { useToast } from "../../notifications/ToastProvider";

// Ida y vuelta simulada de las escrituras (edición y baja), para que el estado
// en vuelo exista y se pueda ver. Cuando esté la API, este `await` pasa a ser
// la llamada real y un fallo revierte el cambio optimista (ver "Datos
// necesarios" en el design de la historia).
const WRITE_ROUND_TRIP_MS = 250;

/** Cómo cada pantalla aplica una escritura sobre su propia lista de posteos. */
export type PostListWrites = {
    edit: (postId: number, text: string) => void;
    remove: (postId: number) => void;
};

// Editar y eliminar comparten el mismo ciclo —cambio optimista, espera de la
// escritura, candado anti doble-click y aviso al terminar—; lo único que cambia
// entre pantallas es sobre qué lista se aplica. Igual que `usePostLikes`, vive
// acá una sola vez y cada pantalla (feed, perfil) pasa sus propios updaters.
export function usePostMutations({ edit, remove }: PostListWrites) {
    const { showToast } = useToast();
    const confirm = useConfirm();
    const [pendingPosts, setPendingPosts] = useState<ReadonlySet<number>>(() => new Set());

    const runWrite = useCallback(
        async (postId: number, write: () => void, message: string) => {
            write();
            setPendingPosts((current) => new Set(current).add(postId));
            await new Promise((resolve) => setTimeout(resolve, WRITE_ROUND_TRIP_MS));
            setPendingPosts((current) => {
                const next = new Set(current);
                next.delete(postId);
                return next;
            });
            showToast("success", message);
        },
        [showToast]
    );

    const editPost = useCallback(
        (postId: number, text: string) => {
            void runWrite(postId, () => edit(postId, text), "Posteo actualizado.");
        },
        [edit, runWrite]
    );

    // La baja no toca nada hasta que la persona confirma: el diálogo del
    // sistema de diseño bloquea con la acción destructiva y, si cancela, el
    // posteo queda tal cual estaba.
    const deletePost = useCallback(
        async (postId: number) => {
            const confirmed = await confirm({
                title: "¿Eliminar este posteo?",
                description: "Se da de baja para siempre. No se puede deshacer.",
                confirmLabel: "Eliminar posteo",
                tone: "danger"
            });
            if (!confirmed) return;

            await runWrite(postId, () => remove(postId), "Posteo eliminado.");
        },
        [confirm, remove, runWrite]
    );

    return { editPost, deletePost, pendingPosts };
}
