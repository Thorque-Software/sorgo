import { useState, type CSSProperties, type ReactNode } from "react";
import { Alert, Badge, BrandLockup, Button, Checkbox, DatePicker, Field, Icon, Input, KmPosts, RoadNotice, RouteSign, SegmentedControl, Select, Switch, TimePicker } from "../../design-system";

const ramps: Array<[string, string[]]> = [
    ["ruta", ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900"]],
    ["senal", ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900"]],
    ["servicio", ["50", "100", "200", "500", "600", "700", "800"]],
    ["asfalto", ["0", "50", "100", "200", "300", "400", "500", "600", "700", "800", "900"]]
];

const typeScale = ["5xl", "4xl", "3xl", "2xl", "xl", "lg", "md", "base", "sm", "xs"];

const docs: Array<[string, "success" | "warning" | "error", string]> = [
    ["DNI", "success", "En regla"],
    ["Licencia clase E.1", "success", "En regla"],
    ["LiNTI", "warning", "Vence en 5 días"],
    ["Certificado ART", "error", "Falta cargar"],
    ["RTO/VTV del tractor", "success", "En regla"],
    ["Carta de porte (CTG 101 2054 8873)", "success", "Activa"]
];

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
            <h2 style={{ fontSize: "var(--text-xl)" }}>{title}</h2>
            {children}
        </section>
    );
}

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "var(--space-3)", alignItems: "center" };

const granos = ["Soja", "Maíz", "Trigo", "Sorgo", "Girasol"];

function PickerSpecimen() {
    const [grano, setGrano] = useState("Soja");
    const [fecha, setFecha] = useState("2026-11-28");
    const [hora, setHora] = useState("07:42");
    const [apertura, setApertura] = useState("");
    const [eta, setEta] = useState("146");
    const [cpeCargada, setCpeCargada] = useState(true);
    const [ocr, setOcr] = useState(false);
    const [vista, setVista] = useState("Día");
    return (
        <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))", gap: "var(--space-4)" }}>
                <Field label="Grano" htmlFor="ds-grano"><Select id="ds-grano" options={granos} value={grano} onChange={(e) => setGrano(e.target.value)} /></Field>
                <Field label="Acopio" htmlFor="ds-acopio" error="Elegí un acopio"><Select id="ds-acopio" placeholder="Elegir acopio" options={["Acopio La Ribera", "Timbúes Playa 3"]} invalid /></Field>
                <Field label="Fecha de salida" htmlFor="ds-fecha"><DatePicker id="ds-fecha" value={fecha} onChange={(e) => setFecha(e.target.value)} /></Field>
                <Field label="Hora de salida" htmlFor="ds-hora" hint="Cada 5 minutos"><TimePicker id="ds-hora" step={5} value={hora} onChange={(e) => setHora(e.target.value)} /></Field>
                <Field label="Apertura" htmlFor="ds-apertura"><TimePicker id="ds-apertura" value={apertura} onChange={(e) => setApertura(e.target.value)} /></Field>
                <Field label="ETA real" htmlFor="ds-eta"><Input id="ds-eta" type="number" min={0} iconStart="route" suffix="min" value={eta} onChange={(e) => setEta(e.target.value)} /></Field>
            </div>
            <div style={row}>
                <Checkbox label="Carta de porte cargada" checked={cpeCargada} onChange={(e) => setCpeCargada(e.target.checked)} />
                <Switch label="Papeles en regla" checked={ocr} onChange={(e) => setOcr(e.target.checked)} />
            </div>
            <SegmentedControl options={["Día", "Semana", "Mes"]} value={vista} onChange={setVista} style={{ maxWidth: 360 }} />
        </>
    );
}

function TripHome() {
    return (
        <div style={{ width: "100%", maxWidth: 390, minHeight: 844, background: "var(--surface-page)", border: "1px solid var(--border-default)", borderRadius: "var(--radius-xl)", overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "var(--space-6) var(--space-5) var(--space-4)" }}>
                <BrandLockup height={24} />
                <span style={{ font: "var(--weight-bold) var(--text-sm) var(--font-display)", border: "2px solid var(--asfalto-900)", borderRadius: "6px 6px 14px 14px", padding: "6px 10px" }}>RN 9</span>
            </header>
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)", padding: "0 var(--space-4) var(--space-5)" }}>
                <RouteSign destination="Acopio La Ribera" distance="146 km" value="14:12" valueLabel="llegada · turno 14:30" detail="Timbúes · Playa 3 · 18 min de margen" />
                <KmPosts total={146} posts={[0, 50, 100, 146]} current={56} />
                <RoadNotice title="15 km de tierra mojada: +32 min">Un GPS común diría 1 h 52. Llovieron 18 mm ayer en el tramo final.</RoadNotice>
                <div>
                    {docs.slice(2, 5).map(([name, tone, label]) => (
                        <div key={name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "var(--space-3)", padding: "var(--space-3) var(--space-4)", borderBottom: "1px solid var(--border-subtle)" }}>
                            <span style={{ fontWeight: "var(--weight-semibold)" }}>{name}</span>
                            <Badge tone={tone} dot>{label}</Badge>
                        </div>
                    ))}
                </div>
                <Button size="lg" fullWidth iconStart="qr-code">Mostrar QR de ingreso</Button>
            </div>
        </div>
    );
}

export function DesignSystemPage() {
    return (
        <div style={{ minHeight: "100dvh", background: "var(--surface-page)" }}>
            <header style={{ background: "var(--surface-brand)", color: "var(--text-inverse)", padding: "var(--space-5) var(--gutter-page)", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "var(--space-4)" }}>
                <BrandLockup height={28} inverse />
                <span style={{ font: "var(--weight-semibold) var(--text-md) var(--font-display)" }}>Sistema de diseño · Ruta Nacional</span>
            </header>
            <main style={{ maxWidth: "var(--width-content)", margin: "0 auto", padding: "var(--space-10) clamp(var(--space-4), 4vw, var(--gutter-page))", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 390px), 1fr))", gap: "var(--space-12)", alignItems: "start" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-10)" }}>
                    <Section title="Color">
                        {ramps.map(([name, steps]) => (
                            <div key={name} style={{ display: "grid", gridTemplateColumns: "repeat(11, minmax(0, 1fr))", gap: 4, alignItems: "stretch" }}>
                                <span style={{ gridColumn: "1 / -1", font: "var(--weight-bold) var(--text-sm) var(--font-display)" }}>{name}</span>
                                {steps.map((step) => (
                                    <span key={step} title={`--${name}-${step}`} style={{ height: 44, borderRadius: "var(--radius-sm)", background: `var(--${name}-${step})`, border: "1px solid var(--border-subtle)", display: "flex", alignItems: "flex-end", padding: 4, fontSize: "var(--text-2xs)", color: Number(step) >= (name === "senal" ? 700 : 500) ? "var(--asfalto-0)" : "var(--asfalto-900)" }}>{step}</span>
                                ))}
                            </div>
                        ))}
                    </Section>
                    <Section title="Tipografía">
                        {typeScale.map((step) => (
                            <p key={step} style={{ display: "flex", alignItems: "baseline", gap: "var(--space-4)" }}>
                                <code style={{ width: 48, color: "var(--text-muted)" }}>{step}</code>
                                <span style={{ fontFamily: "var(--font-display)", fontWeight: "var(--weight-bold)", fontSize: `var(--text-${step})`, lineHeight: "var(--leading-tight)" }}>Turno 14:30 · Playa 3</span>
                            </p>
                        ))}
                        <p style={{ maxWidth: "var(--width-prose)" }}>Barlow para leer: párrafos, celdas y rótulos. Las cifras son tabulares en toda la app, así las horas y los kilómetros no bailan.</p>
                        <p><code>CTG 101 2054 8873 · CUIT 20-28456123-7 · AF 230 RM</code></p>
                    </Section>
                    <Section title="Acciones">
                        <div style={row}>
                            <Button iconStart="qr-code">Mostrar QR</Button>
                            <Button variant="accent" iconStart="clock">Avisar demora</Button>
                            <Button variant="secondary">Ver ruta</Button>
                            <Button variant="ghost">Cancelar</Button>
                            <Button variant="danger">Rechazar papel</Button>
                            <Button loading>Validando</Button>
                            <Button disabled>Sin turno</Button>
                        </div>
                    </Section>
                    <Section title="Estados de papeles">
                        <div style={row}>
                            {docs.map(([name, tone, label]) => <Badge key={name} tone={tone} dot>{name}: {label}</Badge>)}
                            <Badge tone="brand" icon="truck">En viaje</Badge>
                            <Badge tone="accent">Turno movido</Badge>
                        </div>
                    </Section>
                    <Section title="Avisos">
                        <RoadNotice title="Llovizna desde las 16 en el tramo de tierra">Salí antes de las 12 para no perder el turno.</RoadNotice>
                        <Alert tone="info" title="El acopio abre la playa 3 a las 14:00">Te avisamos si el turno se mueve.</Alert>
                        <Alert tone="error" title="La foto del certificado ART no se lee">Sacala de nuevo con buena luz y sin reflejos.</Alert>
                        <Alert tone="success" title="Papeles del camión en regla" />
                    </Section>
                    <Section title="Formulario">
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))", gap: "var(--space-4)" }}>
                            <Field label="CUIT" hint="Sin guiones" htmlFor="cuit"><Input id="cuit" defaultValue="20284561237" inputMode="numeric" /></Field>
                            <Field label="CTG" error="Tiene que tener 11 dígitos" htmlFor="ctg"><Input id="ctg" defaultValue="1012054887" invalid inputMode="numeric" /></Field>
                        </div>
                    </Section>
                    <Section title="Selectores">
                        <PickerSpecimen />
                    </Section>
                    <Section title="Íconos">
                        <div style={row}>
                            {["truck", "route", "map-pin", "navigation", "clock", "qr-code", "scan-face", "file-check", "file-clock", "file-x", "shield-check", "cloud-rain", "sun", "users"].map((name) => (
                                <span key={name} title={name} style={{ display: "grid", placeItems: "center", width: 44, height: 44, borderRadius: "var(--radius-md)", background: "var(--surface-card)", border: "1px solid var(--border-subtle)" }}><Icon name={name} size={22} /></span>
                            ))}
                        </div>
                    </Section>
                </div>
                <aside style={{ position: "sticky", top: "var(--space-6)", display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
                    <h2 style={{ fontSize: "var(--text-xl)" }}>Pantalla del camionero</h2>
                    <TripHome />
                    <p style={{ fontSize: "var(--text-sm)", color: "var(--text-muted)" }}>Datos de ejemplo.</p>
                </aside>
            </main>
        </div>
    );
}
