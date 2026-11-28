// Plantilla de Leaflet para la capa de tránsito. Las imágenes pasan por el
// back (que pone la clave de TomTom) y el navegador no puede mandar el header
// Authorization en un <img>: el token va en la URL.
export function urlTilesTransito(token: string): string {
    return `${import.meta.env.VITE_API_URL}/transito/{z}/{x}/{y}.png?token=${encodeURIComponent(token)}`;
}
