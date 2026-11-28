Usá `Checkbox` para marcar elementos de una lista o aceptar una condición antes de enviar un formulario.
Para un ajuste que tiene efecto al instante, `Switch`. La etiqueta entera se puede tocar (44 px de alto).
`onChange` tiene la forma de `Switch` y de un checkbox nativo: `e.target.checked`.

```jsx
<Checkbox label="Carta de porte cargada" checked={cpe} onChange={(e) => setCpe(e.target.checked)} />
```
