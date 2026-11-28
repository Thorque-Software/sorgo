import { useCallback } from "react";
import { useAuth } from "../auth/AuthContext";
import { useToast } from "../notifications/ToastProvider";

// No hay `navigate` acá a propósito: al quedar `user` en null, RequireAuth
// desmonta el layout y manda al login. Una sola fuente de verdad para el
// rebote, y el toast sobrevive porque el ToastProvider está por encima.
export function useLogout() {
    const { logout } = useAuth();
    const { showToast } = useToast();

    return useCallback(() => {
        logout();
        showToast("success", "Sesión cerrada.");
    }, [logout, showToast]);
}
