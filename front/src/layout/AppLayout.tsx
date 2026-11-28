import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Avatar, IconButton, SidebarNav } from "../design-system";
import { useAuth } from "../auth/AuthContext";
import type { UserRole } from "../auth/AuthContext";
import { useToast } from "../notifications/ToastProvider";

// Cada entry de navegación es también un segmento de ruta (ver App.tsx):
// `value` de SidebarNav = primer segmento del path.
// El transporte y el silo comparten este layout de escritorio, pero cada uno
// navega sólo por sus propias secciones.
const NAV_POR_ROL: Record<UserRole, { value: string; label: string; icon: string }[]> = {
    transporte: [{ value: "transporte", label: "Viajes", icon: "route" }],
    admin: [{ value: "transporte", label: "Viajes", icon: "route" }],
    silo: [{ value: "silo", label: "Turnos", icon: "building-2" }],
    camionero: []
};

const INSTALAR = { value: "instalar", label: "Instalar app", icon: "download" };

function currentSection(pathname: string): string {
    return pathname.split("/")[1] ?? "";
}

export function AppLayout() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, logout } = useAuth();
    const { showToast } = useToast();

    // No hay `navigate` acá a propósito: al quedar `user` en null, RequireAuth
    // desmonta este layout y manda al login. Una sola fuente de verdad para el
    // rebote, y el toast sobrevive porque el ToastProvider está por encima.
    const handleLogout = () => {
        logout();
        showToast("success", "Sesión cerrada.");
    };

    const footer = (
        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
            <Avatar name={user?.username ?? ""} size="sm" />
            <span
                style={{
                    flex: 1,
                    minWidth: 0,
                    fontSize: "var(--text-sm)",
                    fontWeight: "var(--weight-medium)",
                    color: "var(--asfalto-100)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap"
                }}
            >
                {user?.username}
            </span>
            <IconButton
                icon="log-out"
                label="Cerrar sesión"
                size="sm"
                style={{ color: "var(--asfalto-300)" }}
                onClick={handleLogout}
            />
        </div>
    );

    return (
        <div style={{ display: "flex", minHeight: "100vh", background: "var(--asfalto-50)" }}>
            <SidebarNav
                items={[...(user ? NAV_POR_ROL[user.role] : []), INSTALAR]}
                value={currentSection(location.pathname)}
                onChange={(value) => navigate(`/${value}`)}
                footer={footer}
            />
            {/* Sin padding propio: cada pantalla arma su Topbar a sangre y el
                cuerpo con el margen de página que le corresponda. */}
            <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", overflowY: "auto" }}>
                <Outlet />
            </div>
        </div>
    );
}
