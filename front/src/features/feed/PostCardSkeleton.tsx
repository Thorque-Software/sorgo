import { Card, Skeleton } from "../../design-system";

// Esqueleto de un posteo: mismas medidas que PostCard (avatar, autor, línea de
// tiempo, texto y contador) para que la lista no salte cuando llegan los datos.
export function PostCardSkeleton() {
    return (
        <Card>
            <div style={{ display: "flex", gap: "var(--space-3)", alignItems: "flex-start" }}>
                <Skeleton circle height={32} />
                <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
                    <Skeleton width={140} height={14} />
                    <Skeleton height={10} />
                    <Skeleton width="72%" height={10} />
                    <div
                        style={{
                            marginTop: "var(--space-3)",
                            paddingTop: "var(--space-2)",
                            borderTop: "1px solid var(--border-subtle)"
                        }}
                    >
                        {/* Mismo alto que el botón de me gusta, para que la fila no salte. */}
                        <Skeleton width={104} height={26} radius="var(--radius-sm)" />
                    </div>
                </div>
            </div>
        </Card>
    );
}
