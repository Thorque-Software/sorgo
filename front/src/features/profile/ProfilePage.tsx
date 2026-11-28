import { useNavigate, useParams } from "react-router-dom";
import { Avatar, Button, Card, EmptyState, Topbar } from "../../design-system";
import { useAuth } from "../../auth/AuthContext";
import { formatCount } from "../../lib/format";
import { PostCard } from "../feed/PostCard";
import { PostCardSkeleton } from "../feed/PostCardSkeleton";
import { ProfileHeader, ProfileHeaderSkeleton } from "./ProfileHeader";
import { useProfile } from "./useProfile";

const SKELETON_COUNT = 2;

// Perfil de otra persona: quién es arriba y, debajo, lo que publicó, de lo más
// reciente a lo más viejo. La columna es la misma del feed para que pasar de
// un lado al otro no mueva el contenido de lugar.
export function ProfilePage() {
    const { username } = useParams<{ username: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { profile, posts, loading, pendingLikes, toggleLike, editPost, deletePost, pendingPosts } =
        useProfile(username);

    const goToFeed = () => navigate("/inicio");

    return (
        <>
            <Topbar
                breadcrumb="Comunidad"
                title={profile?.name ?? username ?? "Perfil"}
                actions={
                    <Button variant="ghost" size="sm" iconStart="chevron-left" onClick={goToFeed}>
                        Volver al inicio
                    </Button>
                }
                user={user ? <Avatar name={user.username} size="sm" /> : null}
            />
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
                    {loading ? <ProfileHeaderSkeleton /> : profile ? <ProfileHeader profile={profile} /> : null}

                    <section
                        aria-busy={loading}
                        aria-label={profile ? `Posteos de ${profile.name}` : "Posteos"}
                        style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}
                    >
                        {!loading && !profile ? (
                            <Card>
                                <EmptyState
                                    icon="user-round"
                                    title="No encontramos ese perfil"
                                    description="Puede que el nombre haya cambiado o que la cuenta ya no exista."
                                    action={<Button onClick={goToFeed}>Volver al feed</Button>}
                                />
                            </Card>
                        ) : (
                            <>
                                <div
                                    style={{
                                        display: "flex",
                                        alignItems: "baseline",
                                        justifyContent: "space-between",
                                        gap: "var(--space-3)"
                                    }}
                                >
                                    <h2 style={{ fontSize: "var(--text-lg)" }}>Posteos</h2>
                                    {!loading && profile ? (
                                        <span
                                            style={{
                                                fontFamily: "var(--font-mono)",
                                                fontSize: "var(--text-xs)",
                                                color: "var(--text-muted)"
                                            }}
                                        >
                                            {formatCount(posts.length)}
                                        </span>
                                    ) : null}
                                </div>

                                {loading ? (
                                    Array.from({ length: SKELETON_COUNT }, (_, index) => (
                                        <PostCardSkeleton key={index} />
                                    ))
                                ) : posts.length === 0 ? (
                                    <Card>
                                        <EmptyState
                                            icon="file-text"
                                            title="Todavía no publicó nada"
                                            description={`Cuando ${profile?.name ?? "esta persona"} comparta algo, aparece acá.`}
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
                            </>
                        )}
                    </section>
                </div>
            </div>
        </>
    );
}
