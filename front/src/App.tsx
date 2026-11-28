import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { ToastProvider } from "./notifications/ToastProvider";
import { ConfirmProvider } from "./notifications/ConfirmProvider";
import { AppLayout } from "./layout/AppLayout";
import { LoginPage } from "./features/auth/LoginPage";
import { RegisterPage } from "./features/auth/RegisterPage";
import { PublicOnlyRoute } from "./features/auth/PublicOnlyRoute";
import { RequireAuth } from "./features/auth/RequireAuth";
import { FeedPage } from "./features/feed/FeedPage";
import { ProfilePage } from "./features/profile/ProfilePage";
import { InstallAppPage } from "./features/pwa/InstallAppPage";
import { OfflineGate } from "./features/pwa/OfflineGate";
import { DesignSystemPage } from "./features/design-system/DesignSystemPage";
import { TurneroShell } from "./features/turnero/components/TurneroShell";
import { SiloPage } from "./features/turnero/views/SiloPage";
import { CamioneroPage } from "./features/turnero/views/CamioneroPage";

function App() {
    return (
        <ToastProvider>
            <ConfirmProvider>
                <AuthProvider>
                    <BrowserRouter>
                        {/* Sin conexión se reemplaza la app entera por la pantalla de
                            aviso: cubre cualquier ruta sin repetir la comprobación. */}
                        <OfflineGate>
                            <Routes>
                                <Route path="/sistema" element={<DesignSystemPage />} />

                                <Route path="/turnero" element={<TurneroShell />}>
                                    <Route index element={<SiloPage />} />
                                    <Route path="pase" element={<CamioneroPage />} />
                                </Route>

                                {/* Pantallas de sesión: sólo sin sesión abierta. */}
                                <Route element={<PublicOnlyRoute />}>
                                    <Route path="/login" element={<LoginPage />} />
                                    <Route path="/registro" element={<RegisterPage />} />
                                </Route>

                                {/* Todo lo demás pide sesión y vive dentro del layout con navegación. */}
                                <Route element={<RequireAuth />}>
                                    <Route element={<AppLayout />}>
                                        <Route index element={<FeedPage />} />
                                        <Route path="instalar" element={<InstallAppPage />} />
                                        <Route path="usuarios/:username" element={<ProfilePage />} />
                                    </Route>
                                </Route>

                                <Route path="*" element={<Navigate to="/" replace />} />
                            </Routes>
                        </OfflineGate>
                    </BrowserRouter>
                </AuthProvider>
            </ConfirmProvider>
        </ToastProvider>
    );
}

export default App;
