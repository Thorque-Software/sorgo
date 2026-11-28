import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { ToastProvider } from "./notifications/ToastProvider";
import { ConfirmProvider } from "./notifications/ConfirmProvider";
import { AppLayout } from "./layout/AppLayout";
import { CamioneroLayout } from "./layout/CamioneroLayout";
import { LoginPage } from "./features/auth/LoginPage";
import { RegisterPage } from "./features/auth/RegisterPage";
import { PublicOnlyRoute } from "./features/auth/PublicOnlyRoute";
import { RequireAuth } from "./features/auth/RequireAuth";
import { RequireRole } from "./features/auth/RequireRole";
import { HomeByRole } from "./features/auth/HomeByRole";
import { ViajePage } from "./features/viaje/ViajePage";
import { ViajesPage } from "./features/viaje/ViajesPage";
import { TransporteHome } from "./features/transporte/TransporteHome";
import { SiloHome } from "./features/silo/SiloHome";
import { ProfilePage } from "./features/profile/ProfilePage";
import { InstallAppPage } from "./features/pwa/InstallAppPage";
import { OfflineGate } from "./features/pwa/OfflineGate";
import { DesignSystemPage } from "./features/design-system/DesignSystemPage";
import { TurneroShell } from "./features/turnero/components/TurneroShell";
import { SiloPage } from "./features/turnero/views/SiloPage";
import { CamioneroPage } from "./features/turnero/views/CamioneroPage";
import { LandingPage } from "./features/landing/LandingPage";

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
                                <Route path="/" element={<LandingPage />} />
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

                                {/* Cada rol tiene su propia vista: el camionero en el celular,
                                    el transporte y el silo en escritorio. */}
                                <Route element={<RequireAuth />}>
                                    <Route path="inicio" element={<HomeByRole />} />

                                    <Route element={<RequireRole roles={["camionero"]} />}>
                                        <Route element={<CamioneroLayout />}>
                                            <Route path="viaje" element={<ViajesPage />} />
                                            <Route path="viaje/:id" element={<ViajePage />} />
                                        </Route>
                                    </Route>

                                    <Route element={<AppLayout />}>
                                        <Route element={<RequireRole roles={["transporte", "admin"]} />}>
                                            <Route path="transporte" element={<TransporteHome />} />
                                        </Route>
                                        <Route element={<RequireRole roles={["silo"]} />}>
                                            <Route path="silo" element={<SiloHome />} />
                                        </Route>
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
