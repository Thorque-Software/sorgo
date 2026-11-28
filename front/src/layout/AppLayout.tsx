import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Icon, SessionUser, SidebarNav } from "../design-system";
import { useAuth } from "../auth/AuthContext";
import type { UserRole } from "../auth/AuthContext";
import { useLogout } from "./useLogout";
import "./AppLayout.css";

// Cada entry de navegación es también un segmento de ruta (ver App.tsx):
// `value` de SidebarNav = primer segmento del path.
// El transporte y el silo comparten este layout de escritorio, pero cada uno
// navega sólo por sus propias secciones. Instalar vive en el pie, no compite con ellas.
const NAV_POR_ROL: Record<UserRole, { value: string; label: string; icon: string }[]> = {
    transporte: [{ value: "transporte", label: "Camioneros", icon: "users" }],
    admin: [{ value: "transporte", label: "Camioneros", icon: "users" }],
    silo: [{ value: "silo", label: "Turnos", icon: "building-2" }],
    camionero: []
};

function currentSection(pathname: string): string {
    return pathname.split("/")[1] ?? "";
}

export function AppLayout() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();
    const logout = useLogout();

    return (
        <div className="app-layout">
            <SidebarNav
                items={user ? NAV_POR_ROL[user.role] : []}
                value={currentSection(location.pathname)}
                onChange={(value) => navigate(`/${value}`)}
                footer={
                    <>
                        <Link to="/instalar" className="app-layout__install-link">
                            <Icon name="download" size={18} />
                            Instalar la app
                        </Link>
                        <SessionUser name={user?.username ?? ""} onLogout={logout} />
                    </>
                }
            />
            <div className="app-layout__main">
                <Outlet />
            </div>
        </div>
    );
}
