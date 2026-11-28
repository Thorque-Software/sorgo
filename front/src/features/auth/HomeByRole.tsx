import { Navigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import type { UserRole } from "../../auth/AuthContext";

// El admin todavía no tiene vista propia: usa la del transporte hasta que se
// defina qué opera.
const INICIO_POR_ROL: Record<UserRole, string> = {
    camionero: "/viaje",
    transporte: "/transporte",
    silo: "/silo",
    admin: "/transporte"
};

export function HomeByRole() {
    const { user } = useAuth();
    return <Navigate to={user ? INICIO_POR_ROL[user.role] : "/login"} replace />;
}
