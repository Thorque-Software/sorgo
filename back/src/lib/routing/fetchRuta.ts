import { ApiError } from "../http/errors";

// Si el proveedor de rutas falla, el problema no es del pedido del usuario:
// se responde 502 para que el front muestre "probá de nuevo" y no un error
// de datos.
export async function fetchRuta<T>(url: string, proveedor: string): Promise<T> {
    const respuesta = await fetch(url);
    if (!respuesta.ok) {
        throw new ApiError(502, `No pudimos calcular la ruta con ${proveedor}`, "RutaNoDisponible");
    }
    return (await respuesta.json()) as T;
}
