import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Icon, SessionUser, SidebarNav } from "../design-system";
import { useAuth } from "../auth/AuthContext";
import { useLogout } from "./useLogout";
import "./AppLayout.css";

// Cada entry de navegación es también un segmento de ruta (ver App.tsx):
// `value` de SidebarNav = primer segmento del path. Las etiquetas son de una
// palabra porque en el teléfono van debajo del ícono, en la barra de pestañas.
const NAV_ITEMS = [
    { value: "", label: "Viajes", icon: "truck", href: "/" }
];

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
                items={NAV_ITEMS}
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
