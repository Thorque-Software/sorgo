import { Outlet } from "react-router-dom";
import { BrandLockup, IconButton } from "../design-system";
import { useAuth } from "../auth/AuthContext";
import { useToast } from "../notifications/ToastProvider";

// El camionero usa el celular con una mano en la cabina: sin barra lateral,
// una columna angosta y la salida de la cuenta siempre a mano arriba.
export function CamioneroLayout() {
    const { logout } = useAuth();
    const { showToast } = useToast();

    const handleLogout = () => {
        logout();
        showToast("success", "Sesión cerrada.");
    };

    return (
        <div style={{ minHeight: "100vh", background: "var(--asfalto-50)" }}>
            <header
                style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    height: "var(--height-topbar)",
                    padding: "0 var(--space-4)",
                    background: "var(--ruta-700)"
                }}
            >
                <BrandLockup inverse height={26} />
                <IconButton
                    icon="log-out"
                    label="Cerrar sesión"
                    size="lg"
                    style={{ color: "var(--asfalto-0)" }}
                    onClick={handleLogout}
                />
            </header>
            <main
                style={{
                    maxWidth: 560,
                    margin: "0 auto",
                    padding: "var(--space-4) var(--space-4) calc(var(--space-8) + var(--safe-bottom))",
                    display: "flex",
                    flexDirection: "column",
                    gap: "var(--space-4)"
                }}
            >
                <Outlet />
            </main>
        </div>
    );
}
