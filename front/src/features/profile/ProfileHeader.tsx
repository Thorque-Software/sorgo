import { Avatar, Card, Icon, Skeleton } from "../../design-system";
import { formatDate } from "../../lib/format";
import type { Profile } from "./useProfile";

// Encabezado del perfil ajeno: quién es (avatar + nombre) y desde cuándo es
// parte de la comunidad. Nada más: lo que publicó va debajo, en el listado.
export function ProfileHeader({ profile }: { profile: Profile }) {
    return (
        <Card>
            <div style={{ display: "flex", gap: "var(--space-4)", alignItems: "center" }}>
                <Avatar name={profile.name} size="lg" style={{ width: 56, height: 56, fontSize: "var(--text-sm)" }} />
                <div style={{ minWidth: 0 }}>
                    <h1
                        style={{
                            fontFamily: "var(--font-display)",
                            fontSize: "var(--text-xl)",
                            fontWeight: "var(--weight-semibold)",
                            letterSpacing: "var(--tracking-tight)",
                            overflowWrap: "anywhere"
                        }}
                    >
                        {profile.name}
                    </h1>
                    <p
                        style={{
                            fontFamily: "var(--font-mono)",
                            fontSize: "var(--text-xs)",
                            color: "var(--text-muted)"
                        }}
                    >
                        @{profile.username}
                    </p>
                </div>
            </div>

            <p
                style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--space-2)",
                    marginTop: "var(--space-4)",
                    paddingTop: "var(--space-3)",
                    borderTop: "1px solid var(--border-subtle)",
                    fontSize: "var(--text-sm)",
                    color: "var(--text-muted)"
                }}
            >
                <Icon name="calendar" size={16} />
                Es parte de la comunidad desde el {formatDate(profile.joinedAt)}
            </p>
        </Card>
    );
}

// Mismo alto que ProfileHeader para que el listado no salte al llegar los datos.
export function ProfileHeaderSkeleton() {
    return (
        <Card>
            <div style={{ display: "flex", gap: "var(--space-4)", alignItems: "center" }}>
                <Skeleton circle height={56} />
                <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
                    <Skeleton width={180} height={20} />
                    <Skeleton width={90} height={12} />
                </div>
            </div>
            <div
                style={{
                    marginTop: "var(--space-4)",
                    paddingTop: "var(--space-3)",
                    borderTop: "1px solid var(--border-subtle)"
                }}
            >
                <Skeleton width={240} height={14} />
            </div>
        </Card>
    );
}
