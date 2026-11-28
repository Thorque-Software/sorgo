# Documentación de la API (Bruno)

La colección de Bruno vive acá, al lado del back, para que la documentación de
cada endpoint se versiona con el código que la implementa.

## Abrir la colección

1. Abrir Bruno.
2. `Open Collection` y elegir `back/docs`.
3. Seleccionar el environment `local`.
4. Correr `Auth/Login` (o `Auth/Register` si el usuario no existe). El script
   guarda el JWT en la variable de colección `token`.
5. Los requests con `auth: inherit` usan ese token automáticamente.

El `host` por defecto es `http://localhost:3001` y se puede cambiar en
`environments/local.bru` o desde el environment de Bruno.

## Agregar un endpoint nuevo

Todo endpoint que se sume al back tiene que venir con su request en esta
colección. Un PR sin la request correspondiente se considera incompleto.

1. Crear una carpeta por módulo: `Auth/`, `Documents/`, `Trips/`, `Silos/`,
   etc.
2. Crear un archivo `<Nombre>.bru` con:
   - `meta`: nombre, `type: http` y `seq` para ordenar.
   - Método (`get`, `post`, `put`, `patch`, `delete`) con `url: {{host}}/...`.
   - `auth: none` si es público; `auth: inherit` si usa el token.
   - Body si corresponde: `body: json` o `body: multipartForm` en el método,
     y después el bloque `body:json` / `body:multipart-form`.
   - `docs` con qué hace, parámetros, respuesta esperada y errores.
   - `script:post-response` si la respuesta deja una variable para el resto
     (por ejemplo `token` o `documentId`).
3. Si el request usa una variable nueva de colección, agregarla en
   `collection.bru` con un valor vacío y documentarla.
4. Probar el request contra el back local antes de commitear.
5. Actualizar la tabla de endpoints del `README.md` de la raíz si el endpoint
   es parte del contrato público.

## Convenciones

- No commitear tokens, API keys ni datos personales reales.
- Las muestras de documentos son las ficticias de
  `docs/ejemplos-documentos/muestras-ficticias/`.
- Para adjuntar un archivo, Bruno usa `@file(...)`. La ruta es relativa a la
  raíz de la colección (`back/docs`); desde ahí se llega al repo con
  `../../docs/...`.
- Un archivo por request. Si hace falta más de uno, usar la misma clave
  `files` repetida o dejar la segunda como `~files` deshabilitada hasta que
  Bruno la soporte en ese request.
- Las respuestas de error del back usan `{ "success": false, "errors": [...] }`;
  documentar el status y el motivo, no el texto exacto.

## Estado actual

| Carpeta | Requests |
|---|---|
| `Auth/` | Register, Login, Get me, Update |
| `Choferes/` | List, Get, Create |
| `Documents/` | Upload, List, Get, Validate, Review, Get file |

## Documentos

El flujo es asincrónico:

1. `Documents/Upload` responde `202` con `status: "queue"` y guarda el
   `documentId` en la variable de colección.
2. `Documents/Get` consulta el estado; cuando pasa a `done` trae los documentos
   normalizados.
3. `Documents/Validate` cruza los documentos entre sí y contra el viaje, y
   devuelve `verde / amarillo / rojo`.
4. `Documents/Review` aprueba o rechaza el legajo; un amarillo aprobado
   habilita el QR.
5. `Documents/Get file` devuelve el archivo original autenticado.
6. `Documents/List` lista las cargas por entidad y estado.

Límites: hasta 10 archivos, 10 MB por archivo, JPG/PNG/WEBP/PDF. PDF todavía
no se convierte a imagen en el MVP; la carga queda `failed` con un mensaje
claro para derivar a revisión manual.
