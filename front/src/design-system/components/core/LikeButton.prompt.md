# LikeButton

Cuándo usarlo: cuando un registro lleva una reacción binaria del usuario
(posteo, reseña). El mismo botón da y quita: **no** se pone un botón "me gusta"
y otro "quitar", ni un contador suelto al lado.

- `liked` es el estado, no el evento: se le pasa lo que ya devolvió el servidor
  (o el valor optimista) y el componente sólo dibuja.
- `count` incluye la reacción propia. No se le pasa "likes del resto + el mío":
  se le pasa un único total ya resuelto.
- Con `pending` el control sigue enfocable pero ignora clicks repetidos: es la
  forma de que no se pueda reaccionar dos veces sobre el mismo registro
  mientras la primera escritura viaja. No usar `disabled` para eso.
- El estado positivo usa pino (el verde del producto), no un rojo de "corazón":
  la paleta no tiene un rojo de marca y `--error-600` significa error.

```jsx
<LikeButton liked={post.liked} count={post.likes} onToggle={() => toggleLike(post.id)} />
<LikeButton liked size="sm" count={412} onToggle={quitarLike} />
```

El glifo `heart` se sumó a `assets/icons/` con este componente: el set original
de 48 no tenía ninguna reacción y no se permite dibujar SVG a mano.
