import { Avatar, Card, EmptyState, Topbar } from "../../design-system";
import { useAuth } from "../../auth/AuthContext";
import { useToast } from "../../notifications/ToastProvider";
import { InstallAppBanner } from "../pwa/InstallAppBanner";
import { PostComposer } from "./PostComposer";
import { PostCard } from "./PostCard";
import { PostCardSkeleton } from "./PostCardSkeleton";
import { useFeed } from "./useFeed";

const SKELETON_COUNT = 3;

// El feed es una columna angosta y centrada: el formulario de publicación
// arriba y, debajo, los posteos del más nuevo al más viejo.
export function FeedPage() {
    const { user } = useAuth();
    const { showToast } = useToast();
    const { posts, loading, publish, toggleLike, pendingLikes, editPost, deletePost, pendingPosts } = useFeed();

    const handlePublish = (text: string) => {
        publish(text, user?.username ?? "");
        showToast("success", "Posteo publicado.");
    };

    return (
        <>
            <Topbar breadcrumb="Tu cuenta" title="Feed" user={user ? <Avatar name={user.username} size="sm" /> : null} />
            <div style={{ padding: "var(--gutter-page)", display: "flex", justifyContent: "center" }}>
                <div
                    style={{
                        width: "100%",
                        maxWidth: 640,
                        display: "flex",
                        flexDirection: "column",
                        gap: "var(--space-4)"
                    }}
                >
                    <InstallAppBanner />

                    <PostComposer onSubmit={handlePublish} />

                    <section
                        aria-busy={loading}
                        aria-label="Posteos de la comunidad"
                        style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}
                    >
                        {loading ? (
                            Array.from({ length: SKELETON_COUNT }, (_, index) => <PostCardSkeleton key={index} />)
                        ) : posts.length === 0 ? (
                            <Card>
                                <EmptyState
                                    icon="file-text"
                                    title="Todavía no hay publicaciones"
                                    description="Cuando alguien de la comunidad comparta algo, aparece acá apenas se publique."
                                />
                            </Card>
                        ) : (
                            posts.map((post) => (
                                <PostCard
                                    key={post.id}
                                    post={post}
                                    isOwner={post.author === user?.username}
                                    likePending={pendingLikes.has(post.id)}
                                    writePending={pendingPosts.has(post.id)}
                                    onToggleLike={toggleLike}
                                    onEdit={editPost}
                                    onDelete={deletePost}
                                />
                            ))
                        )}
                    </section>
                </div>
            </div>
        </>
    );
}
