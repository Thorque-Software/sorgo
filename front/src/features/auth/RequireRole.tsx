import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import type { UserRole } from "../../auth/AuthContext";

// Va dentro de RequireAuth: si la cuenta entra a una vista que no es la suya
// (un camionero tipeando /transporte), vuelve a su inicio en vez de ver una
// pantalla que el back le va a rechazar.
export function RequireRole({ roles }: { roles: UserRole[] }) {
    const { user } = useAuth();

    if (!user || !roles.includes(user.role)) return <Navigate to="/inicio" replace />;

    return <Outlet />;
}
