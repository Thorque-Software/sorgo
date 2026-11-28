import { Alert, Button, Icon } from "../../../design-system";
import { useEscanerQR } from "../useEscanerQR";

const CAJA = {
    position: "relative",
    width: "100%",
    aspectRatio: "16 / 10",
    maxHeight: 300,
    overflow: "hidden",
    background: "var(--asfalto-900)",
    border: "1px solid var(--border-subtle)",
    borderRadius: "var(--radius-md)"
} as const;

const CENTRADO = {
    position: "absolute",
    inset: 0,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "var(--space-2)",
    padding: "var(--space-4)",
    textAlign: "center",
    color: "var(--asfalto-0)"
} as const;

// El marco no es decoración: recorta la zona que el operador tiene que
// cubrir y oscurece el resto, así apunta al QR y no a la cabina entera.
function Marco() {
    return (
        <div style={{ ...CENTRADO, pointerEvents: "none" }}>
            <div
                style={{
                    height: "72%",
                    aspectRatio: "1",
                    border: "2px solid var(--asfalto-0)",
                    borderRadius: "var(--radius-md)",
                    boxShadow: "0 0 0 9999px color-mix(in srgb, var(--asfalto-900) 45%, transparent)"
                }}
            />
        </div>
    );
}

export function EscanerQR({ alLeer }: { alLeer: (codigo: string) => void }) {
    const { videoRef, estado, mensaje, iniciar, detener } = useEscanerQR({ alLeer });
    const activo = estado === "activo";

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
            <div style={CAJA}>
                <video
                    ref={videoRef}
                    muted
                    playsInline
                    autoPlay
                    aria-label="Vista de la cámara para escanear el QR"
                    style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        // El elemento queda montado siempre para que el hook lo
                        // encuentre al prender la cámara.
                        opacity: activo ? 1 : 0
                    }}
                />

                {activo ? <Marco /> : null}

                {!activo ? (
                    <div style={CENTRADO}>
                        <Icon name="qr-code" size={28} color="color-mix(in srgb, var(--asfalto-0) 70%, transparent)" />
                        <span style={{ fontFamily: "var(--font-display)", fontSize: "var(--text-lg)", fontWeight: "var(--weight-semibold)" }}>
                            {estado === "iniciando" ? "Pidiendo permiso a la cámara…" : "Cámara apagada"}
                        </span>
                        <span style={{ fontSize: "var(--text-sm)", color: "color-mix(in srgb, var(--asfalto-0) 70%, transparent)", maxWidth: "34ch" }}>
                            {estado === "error" ? "Probá de nuevo o cargá el código a mano." : "Prendela y apuntá al QR del parabrisas."}
                        </span>
                    </div>
                ) : null}
            </div>

            {estado === "error" && mensaje ? (
                <Alert tone="warning" title="No pudimos abrir la cámara">
                    {mensaje}
                </Alert>
            ) : null}

            <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)", flexWrap: "wrap" }}>
                {activo ? (
                    <Button variant="secondary" iconStart="x" onClick={detener}>
                        Apagar cámara
                    </Button>
                ) : (
                    <Button
                        variant="primary"
                        iconStart="qr-code"
                        onClick={iniciar}
                        loading={estado === "iniciando"}
                        disabled={estado === "iniciando"}
                    >
                        {estado === "error" ? "Reintentar" : "Prender cámara"}
                    </Button>
                )}
                <span style={{ fontSize: "var(--text-sm)", color: "var(--text-muted)" }}>
                    {activo ? "Apuntá al QR del parabrisas: el ingreso se registra solo." : "Usá la cámara de la computadora de la portería o la del celular."}
                </span>
            </div>
        </div>
    );
}
