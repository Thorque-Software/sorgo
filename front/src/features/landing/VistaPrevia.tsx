import { Badge, BrandLockup, Button, KmPosts, RoadNotice, RouteSign } from "../../design-system";

const DOCUMENTOS_PREVIA = [
    { nombre: "Licencia clase E.1", tono: "success" as const, estado: "En regla" },
    { nombre: "LiNTI", tono: "warning" as const, estado: "Vence en 5 días" },
    { nombre: "Carta de porte", tono: "success" as const, estado: "CTG activo" }
];

// inert: es una imagen de la app, sus botones no tienen que recibir foco ni clics.
export function VistaPrevia() {
    return (
        <div className="landing-telefono" inert>
            <div className="landing-telefono__pantalla">
                <div className="landing-telefono__barra">
                    <BrandLockup height={20} />
                    <Badge tone="neutral">Ejemplo</Badge>
                </div>
                <RouteSign
                    destination="Acopio · Playa 3"
                    distance="146 km"
                    value="14:12"
                    valueLabel="llegada · turno 14:30"
                    detail="18 min de margen"
                />
                <KmPosts total={146} posts={[0, 50, 100, 146]} current={56} currentLabel="Km 56" />
                <RoadNotice title="15 km de tierra mojada: +32 min">
                    Un GPS común diría 1 h 40. Sorgo suma el tramo de tierra y avisa al silo.
                </RoadNotice>
                <ul className="landing-telefono__docs">
                    {DOCUMENTOS_PREVIA.map((documento) => (
                        <li key={documento.nombre}>
                            <span>{documento.nombre}</span>
                            <Badge tone={documento.tono} dot>
                                {documento.estado}
                            </Badge>
                        </li>
                    ))}
                </ul>
                <Button fullWidth iconStart="qr-code">
                    Mostrar QR de ingreso
                </Button>
            </div>
        </div>
    );
}
