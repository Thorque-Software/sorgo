import { useState } from "react";
import { Link } from "react-router-dom";
import { Avatar, Card, IconButton, LikeButton, Tooltip } from "../../design-system";
import { formatDateTime, formatRelativeTime } from "../../lib/format";
import type { Post } from "../posts/types";
import { PostEditor } from "./PostEditor";

type PostCardProps = {
    post: Post;
    /** El posteo es de quien tiene la sesión: recién ahí aparecen editar y eliminar. */
    isOwner: boolean;
    /** Una escritura de reacción de este posteo está en curso. */
    likePending: boolean;
    /** Una escritura de edición o baja de este posteo está en curso. */
    writePending: boolean;
    onToggleLike: (postId: number) => void;
    onEdit: (postId: number, text: string) => void;
    onDelete: (postId: number) => void;
};

// El autor es la puerta de entrada al perfil: es el gesto más natural para
// "conocer" a quien publicó, así que el nombre (y su avatar) llevan siempre al
// perfil del autor.
function profilePath(username: string) {
    return `/usuarios/${encodeURIComponent(username)}`;
}

// Un posteo: autor y "hace cuánto" arriba, texto en el medio y, abajo, la
// reacción. La hora exacta queda a un hover del "hace cuánto". Las acciones de
// autor (editar, eliminar) viven en el pie y sólo se montan cuando el posteo es
// propio; al corregir, el texto deja lugar al editor.
export function PostCard({
    post,
    isOwner,
    likePending,
    writePending,
    onToggleLike,
    onEdit,
    onDelete
}: PostCardProps) {
    const [editing, setEditing] = useState(false);

    const handleSave = (text: string) => {
        onEdit(post.id, text);
        setEditing(false);
    };

    return (
        <Card>
            <article style={{ display: "flex", gap: "var(--space-3)", alignItems: "flex-start" }}>
                <Link to={profilePath(post.author)} aria-label={`Ver el perfil de ${post.author}`}>
                    <Avatar name={post.author} />
                </Link>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <header style={{ display: "flex", alignItems: "baseline", gap: "var(--space-2)", flexWrap: "wrap" }}>
                        <Link
                            to={profilePath(post.author)}
                            style={{
                                color: "var(--text-body)",
                                fontFamily: "var(--font-display)",
                                fontWeight: "var(--weight-semibold)",
                                fontSize: "var(--text-md)",
                                letterSpacing: "var(--tracking-tight)"
                            }}
                        >
                            {post.author}
                        </Link>
                        <Tooltip label={formatDateTime(post.createdAt)}>
                            <time
                                dateTime={post.createdAt}
                                style={{
                                    fontSize: "var(--text-xs)",
                                    color: "var(--text-subtle)"
                                }}
                            >
                                {formatRelativeTime(post.createdAt)}
                            </time>
                        </Tooltip>
                        {post.editedAt ? (
                            <Tooltip label={`Editado el ${formatDateTime(post.editedAt)}`}>
                                <span style={{ fontSize: "var(--text-xs)", color: "var(--text-subtle)" }}>
                                    · editado
                                </span>
                            </Tooltip>
                        ) : null}
                    </header>

                    {editing ? (
                        <PostEditor initialText={post.text} onSave={handleSave} onCancel={() => setEditing(false)} />
                    ) : (
                        <p
                            style={{
                                marginTop: "var(--space-2)",
                                fontSize: "var(--text-sm)",
                                lineHeight: "var(--leading-relaxed)",
                                color: "var(--text-body)",
                                whiteSpace: "pre-wrap",
                                overflowWrap: "anywhere"
                            }}
                        >
                            {post.text}
                        </p>
                    )}

                    <footer
                        style={{
                            marginTop: "var(--space-3)",
                            paddingTop: "var(--space-2)",
                            borderTop: "1px solid var(--border-subtle)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "var(--space-2)"
                        }}
                    >
                        <LikeButton
                            size="sm"
                            liked={post.liked}
                            count={post.likes}
                            pending={likePending}
                            onToggle={() => onToggleLike(post.id)}
                        />

                        {isOwner && !editing ? (
                            <div style={{ display: "flex", alignItems: "center", gap: "var(--space-1)" }}>
                                <IconButton
                                    icon="pencil"
                                    label="Editar posteo"
                                    size="sm"
                                    disabled={writePending}
                                    onClick={() => setEditing(true)}
                                />
                                <IconButton
                                    icon="trash-2"
                                    label="Eliminar posteo"
                                    size="sm"
                                    disabled={writePending}
                                    style={{ color: "var(--text-error)" }}
                                    onClick={() => onDelete(post.id)}
                                />
                            </div>
                        ) : null}
                    </footer>
                </div>
            </article>
        </Card>
    );
}
