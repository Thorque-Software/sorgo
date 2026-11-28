// Posteo de la comunidad. Vive fuera del feed porque lo consumen dos
// pantallas (feed y perfil): el `author` es el username, que es también la
// clave con la que se entra al perfil (ver App.tsx, /usuarios/:username).
export type Post = {
    id: number;
    text: string;
    author: string;
    createdAt: string;
    /** Última edición del texto, si la hubo: la tarjeta lo marca con un "editado". */
    editedAt?: string;
    likes: number;
    /** Si el usuario de la sesión ya reaccionó: el servidor lo resuelve por posteo. */
    liked: boolean;
};
