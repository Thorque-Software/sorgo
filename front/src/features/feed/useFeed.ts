import { useCallback, useEffect, useState } from "react";
import type { Post } from "../posts/types";
import type { ApplyLike } from "../posts/usePostLikes";
import { usePostLikes } from "../posts/usePostLikes";
import { usePostMutations } from "../posts/usePostMutations";

export type { Post } from "../posts/types";

// Muestra local de la fase de diseño: el listado, el alta y las reacciones
// reales salen de la API (ver "Datos necesarios" en el design de la historia).
// Acá vive en memoria sólo para que el feed sea navegable, el estado de carga
// se vea y se pueda ver el botón de me gusta en sus dos estados desde el
// primer render.
const LOAD_DELAY_MS = 900;

const SAMPLE_POSTS: Post[] = [
    {
        id: 1,
        text: "Arrancamos la semana con la corrección de pruebas de «La ciudad ausente». Si alguien quiere sumarse a leer, avise.",
        author: "lucia",
        createdAt: "2026-08-10T14:32:00.000Z",
        likes: 12,
        liked: true
    },
    {
        id: 2,
        text: "¿Alguien probó el nuevo módulo de liquidaciones? Nos ahorró dos días de cierre.",
        author: "martin",
        createdAt: "2026-08-09T18:05:00.000Z",
        likes: 4,
        liked: false
    },
    {
        id: 3,
        text: "Recordatorio: el remito de consignación se firma con el librero antes de salir del depósito.",
        author: "sofia",
        createdAt: "2026-08-08T11:20:00.000Z",
        likes: 0,
        liked: false
    }
];

export function useFeed() {
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);

    // El listado llega ordenado del servidor (más recientes primero); la
    // demora simulada sólo existe para poder ver el estado de carga.
    useEffect(() => {
        const timer = setTimeout(() => {
            setPosts(SAMPLE_POSTS);
            setLoading(false);
        }, LOAD_DELAY_MS);
        return () => clearTimeout(timer);
    }, []);

    // El alta prepende: lo recién publicado queda primero, debajo del formulario.
    const publish = useCallback((text: string, author: string) => {
        const post: Post = { id: Date.now(), text, author, createdAt: new Date().toISOString(), likes: 0, liked: false };
        setPosts((current) => [post, ...current]);
        return post;
    }, []);

    const applyLike = useCallback<ApplyLike>((postId, toggle) => {
        setPosts((current) => current.map((post) => (post.id === postId ? toggle(post) : post)));
    }, []);

    const { pendingLikes, toggleLike } = usePostLikes(applyLike);

    // La edición marca el `editedAt` en la misma pasada que actualiza el texto:
    // la tarjeta necesita las dos cosas para mostrar el "editado".
    const applyEdit = useCallback((postId: number, text: string) => {
        setPosts((current) =>
            current.map((post) => (post.id === postId ? { ...post, text, editedAt: new Date().toISOString() } : post))
        );
    }, []);

    const applyRemove = useCallback((postId: number) => {
        setPosts((current) => current.filter((post) => post.id !== postId));
    }, []);

    const { editPost, deletePost, pendingPosts } = usePostMutations({ edit: applyEdit, remove: applyRemove });

    return { posts, loading, publish, toggleLike, pendingLikes, editPost, deletePost, pendingPosts };
}
