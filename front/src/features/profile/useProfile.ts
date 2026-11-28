import { useCallback, useEffect, useState } from "react";
import type { Post } from "../posts/types";
import type { ApplyLike } from "../posts/usePostLikes";
import { usePostLikes } from "../posts/usePostLikes";
import { usePostMutations } from "../posts/usePostMutations";

export type Profile = {
    username: string;
    /** Nombre visible, tal como lo elige la persona. */
    name: string;
    /** Alta en la app: de acá sale el "es parte de la comunidad desde…". */
    joinedAt: string;
};

// Muestra local de la fase de diseño: los datos del perfil y sus posteos
// reales salen de la API (ver "Datos necesarios" en el design de la historia).
const LOAD_DELAY_MS = 700;

type SampleProfile = Profile & { posts: Omit<Post, "author">[] };

const SAMPLE_PROFILES: Record<string, SampleProfile> = {
    lucia: {
        username: "lucia",
        name: "Lucía Ferreyra",
        joinedAt: "2024-03-12T09:00:00.000Z",
        posts: [
            {
                id: 1,
                text: "Arrancamos la semana con la corrección de pruebas de «La ciudad ausente». Si alguien quiere sumarse a leer, avise.",
                createdAt: "2026-08-10T14:32:00.000Z",
                likes: 12,
                liked: true
            },
            {
                id: 4,
                text: "Terminé de cargar el catálogo de otoño. Quedan 34 títulos, todos con ISBN validado.",
                createdAt: "2026-08-04T10:15:00.000Z",
                likes: 7,
                liked: false
            },
            {
                id: 5,
                text: "Alguien que haya hecho la liquidación de julio en un punto de venta nuevo, ¿me cuenta cómo le fue?",
                createdAt: "2026-07-28T16:40:00.000Z",
                likes: 3,
                liked: false
            }
        ]
    },
    martin: {
        username: "martin",
        name: "Martín Aguirre",
        joinedAt: "2025-01-28T13:20:00.000Z",
        posts: [
            {
                id: 2,
                text: "¿Alguien probó el nuevo módulo de liquidaciones? Nos ahorró dos días de cierre.",
                createdAt: "2026-08-09T18:05:00.000Z",
                likes: 4,
                liked: false
            },
            {
                id: 6,
                text: "Primera semana con stock en dos depósitos. La diferencia se nota en el remito, hay que acostumbrarse.",
                createdAt: "2026-07-30T11:05:00.000Z",
                likes: 9,
                liked: false
            }
        ]
    },
    sofia: {
        username: "sofia",
        name: "Sofía Berón",
        joinedAt: "2026-06-02T08:45:00.000Z",
        posts: [
            {
                id: 3,
                text: "Recordatorio: el remito de consignación se firma con el librero antes de salir del depósito.",
                createdAt: "2026-08-08T11:20:00.000Z",
                likes: 0,
                liked: false
            }
        ]
    }
};

// El servidor devuelve los posteos del usuario más recientes primero; acá se
// ordena igual para que la pantalla no dependa del orden en que estén escritos
// los datos. El `author` se completa con el username: es el único campo que la
// muestra no guarda por posteo, porque acá ya se sabe de quién es el listado.
function postsOf({ username, posts }: SampleProfile): Post[] {
    return posts
        .map((post) => ({ ...post, author: username }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function useProfile(username: string | undefined) {
    const [profile, setProfile] = useState<Profile | null>(null);
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        const timer = setTimeout(() => {
            const sample = username ? SAMPLE_PROFILES[username] : undefined;
            if (!sample) {
                setProfile(null);
                setPosts([]);
            } else {
                setProfile({ username: sample.username, name: sample.name, joinedAt: sample.joinedAt });
                setPosts(postsOf(sample));
            }
            setLoading(false);
        }, LOAD_DELAY_MS);
        return () => clearTimeout(timer);
    }, [username]);

    const applyLike = useCallback<ApplyLike>((postId, toggle) => {
        setPosts((current) => current.map((post) => (post.id === postId ? toggle(post) : post)));
    }, []);

    const { pendingLikes, toggleLike } = usePostLikes(applyLike);

    const applyEdit = useCallback((postId: number, text: string) => {
        setPosts((current) =>
            current.map((post) => (post.id === postId ? { ...post, text, editedAt: new Date().toISOString() } : post))
        );
    }, []);

    const applyRemove = useCallback((postId: number) => {
        setPosts((current) => current.filter((post) => post.id !== postId));
    }, []);

    const { editPost, deletePost, pendingPosts } = usePostMutations({ edit: applyEdit, remove: applyRemove });

    return { profile, posts, loading, pendingLikes, toggleLike, editPost, deletePost, pendingPosts };
}
