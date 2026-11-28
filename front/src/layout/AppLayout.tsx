import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Avatar, IconButton, SidebarNav } from "../design-system";
import { useAuth } from "../auth/AuthContext";
import { useToast } from "../notifications/ToastProvider";

// Cada entry de navegación es también un segmento de ruta (ver App.tsx):
// `value` de SidebarNav = primer segmento del path.
const NAV_ITEMS = [
    { value: "", label: "Feed", icon: "layout-dashboard" },
    { value: "instalar", label: "Instalar app", icon: "download" }
];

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
                items={NAV_ITEMS}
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
