import type { ReactNode } from "react";
import { BrandLockup, Card } from "../../design-system";
import "./AuthShell.css";

type AuthShellProps = {
    title: string;
    subtitle?: string;
    children: ReactNode;
};

// Login y registro comparten exactamente la misma estructura (panel de marca +
// tarjeta con formulario): el único contenido propio de cada pantalla es el
// formulario, que entra por `children`.
export function AuthShell({ title, subtitle, children }: AuthShellProps) {
    return (
        <div className="auth-shell">
            <aside className="auth-shell__brand">
                <BrandLockup height={28} inverse />
                <p className="auth-shell__claim-short">Llegá a tiempo y con los papeles en regla.</p>
                <div className="auth-shell__claim-block">
                    <h2 className="auth-shell__claim">Llegá al acopio a tiempo y con los papeles en regla.</h2>
                    <p className="auth-shell__claim-text">
                        El ETA real cuenta los tramos de tierra y la lluvia reciente, para que no pierdas el turno.
                    </p>
                </div>
            </aside>
            <main className="auth-shell__main">
                <Card className="auth-shell__card">
                    <div className="flex flex-col gap-6">
                        <header className="flex flex-col gap-2">
                            <h1 className="text-2xl">{title}</h1>
                            {subtitle ? (
                                <p className="text-sm text-text-muted text-pretty">
                                    {subtitle}
                                </p>
                            ) : null}
                        </header>
                        {children}
                    </div>
                </Card>
            </main>
        </div>
    );
}
