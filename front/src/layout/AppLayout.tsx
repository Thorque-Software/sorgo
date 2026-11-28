import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Icon, SessionUser, SidebarNav } from "../design-system";
import { useAuth } from "../auth/AuthContext";
import type { UserRole } from "../auth/AuthContext";
import { useLogout } from "./useLogout";
import "./AppLayout.css";

// Cada entry de navegación es una ruta (ver App.tsx) sin la barra inicial.
// El transporte y el silo comparten este layout de escritorio, pero cada uno
// navega sólo por sus propias secciones. Instalar vive en el pie, no compite con ellas.
const NAV_TRANSPORTE = [
    { value: "transporte", label: "Resumen", icon: "chart-column" },
    { value: "transporte/camioneros", label: "Camioneros", icon: "users" },
    { value: "transporte/viajes/nuevo", label: "Cargar viaje", icon: "route" },
    { value: "documentos", label: "Documentos", icon: "file-check" }
];

const NAV_POR_ROL: Record<UserRole, { value: string; label: string; icon: string }[]> = {
    transporte: NAV_TRANSPORTE,
    admin: NAV_TRANSPORTE,
    silo: [{ value: "silo", label: "Turnos", icon: "calendar" }, { value: "silo/grano", label: "Grano", icon: "building-2" }],
    camionero: []
};

// La sección activa es la entrada más larga que coincide con el path:
// "transporte/camioneros/4" marca Camioneros, no Resumen.
function currentSection(pathname: string, items: { value: string }[]): string {
    const ruta = pathname.replace(/^\//, "");
    const coincidentes = items.filter(({ value }) => ruta === value || ruta.startsWith(`${value}/`));
    return coincidentes.sort((a, b) => b.value.length - a.value.length)[0]?.value ?? "";
}

export function AppLayout() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();
    const logout = useLogout();
    const items = user ? NAV_POR_ROL[user.role] : [];

    return (
        <div className="app-layout">
            <SidebarNav
                items={items}
                value={currentSection(location.pathname, items)}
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
