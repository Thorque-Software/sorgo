import { useCallback, useState } from "react";
import type { Post } from "./types";

// Ida y vuelta simulada del toggle, para que se vea el estado `pending` del
// botón (y que no se pueda reaccionar dos veces mientras viaja la escritura).
const LIKE_ROUND_TRIP_MS = 250;

// Dar y quitar son el mismo movimiento sobre el mismo contador: un único
// helper mantiene el total y el estado propio siempre consistentes.
export function togglePostLike(post: Post): Post {
    return { ...post, liked: !post.liked, likes: post.likes + (post.liked ? -1 : 1) };
}

/** Aplica el toggle sobre el posteo indicado dentro de la lista que tenga cada pantalla. */
export type ApplyLike = (postId: number, toggle: (post: Post) => Post) => void;

// La reacción es la misma en el feed y en el perfil: lo único que cambia es la
// lista sobre la que se aplica, así que el estado en vuelo (`pendingLikes`) y
// la espera viven acá una sola vez y cada pantalla pasa su propio updater.
export function usePostLikes(applyLike: ApplyLike) {
    const [pendingLikes, setPendingLikes] = useState<ReadonlySet<number>>(() => new Set());

    // Optimista a propósito: el corazón y la cifra cambian al toque y la
    // escritura viaja después. Cuando esté la API, el `await` de la llamada va
    // acá y un fallo revierte con `togglePostLike` (queda al revés) avisando
    // que no se pudo — hoy la muestra local no puede fallar.
    const toggleLike = useCallback(
        async (postId: number) => {
            applyLike(postId, togglePostLike);
            setPendingLikes((current) => new Set(current).add(postId));
            await new Promise((resolve) => setTimeout(resolve, LIKE_ROUND_TRIP_MS));
            setPendingLikes((current) => {
                const next = new Set(current);
                next.delete(postId);
                return next;
            });
        },
        [applyLike]
    );

    return { pendingLikes, toggleLike };
}
