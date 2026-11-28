import { lazy, Suspense } from "react";
import type { ComponentType } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { ToastProvider } from "./notifications/ToastProvider";
import { ConfirmProvider } from "./notifications/ConfirmProvider";
import { PublicOnlyRoute } from "./features/auth/PublicOnlyRoute";
import { RequireAuth } from "./features/auth/RequireAuth";
import { RequireRole } from "./features/auth/RequireRole";
import { OfflineGate } from "./features/pwa/OfflineGate";
import { FullscreenSpinner } from "./components/FullscreenSpinner";

// Cada pantalla es un chunk propio; los módulos exportan por nombre, de ahí el default armado.
function lazyNamed<K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) {
    return lazy(() => load().then((module) => ({ default: module[name] })));
}

const LoginPage = lazyNamed(() => import("./features/auth/LoginPage"), "LoginPage");
const RegisterPage = lazyNamed(() => import("./features/auth/RegisterPage"), "RegisterPage");
const HomeByRole = lazyNamed(() => import("./features/auth/HomeByRole"), "HomeByRole");
const ViajePage = lazyNamed(() => import("./features/viaje/ViajePage"), "ViajePage");
const ViajesPage = lazyNamed(() => import("./features/viaje/ViajesPage"), "ViajesPage");
const TransporteHome = lazyNamed(() => import("./features/transporte/TransporteHome"), "TransporteHome");
const SiloHome = lazyNamed(() => import("./features/silo/SiloHome"), "SiloHome");
const InstallAppPage = lazyNamed(() => import("./features/pwa/InstallAppPage"), "InstallAppPage");
const DesignSystemPage = lazyNamed(() => import("./features/design-system/DesignSystemPage"), "DesignSystemPage");
const TurneroShell = lazyNamed(() => import("./features/turnero/components/TurneroShell"), "TurneroShell");
const SiloPage = lazyNamed(() => import("./features/turnero/views/SiloPage"), "SiloPage");
const CamioneroPage = lazyNamed(() => import("./features/turnero/views/CamioneroPage"), "CamioneroPage");
const LandingPage = lazyNamed(() => import("./features/landing/LandingPage"), "LandingPage");
const AppLayout = lazyNamed(() => import("./layout/AppLayout"), "AppLayout");
const CamioneroLayout = lazyNamed(() => import("./layout/CamioneroLayout"), "CamioneroLayout");

function App() {
    return (
        <ToastProvider>
            <ConfirmProvider>
                <AuthProvider>
                    <BrowserRouter>
                        {/* Sin conexión se reemplaza la app entera por la pantalla de
                            aviso: cubre cualquier ruta sin repetir la comprobación. */}
                        <OfflineGate>
                            <Suspense fallback={<FullscreenSpinner />}>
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
                                        </Route>
                                    </Route>

                                    <Route path="*" element={<Navigate to="/" replace />} />
                                </Routes>
                            </Suspense>
                        </OfflineGate>
                    </BrowserRouter>
                </AuthProvider>
            </ConfirmProvider>
        </ToastProvider>
    );
}

export default App;
