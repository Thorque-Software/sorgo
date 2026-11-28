Usá `Select` dentro de un `Field` para un set cerrado de opciones (grano, turno, acopio). Se ve como
`Input`; la lista se abre al ancho del campo, con filas de 44 px en el teléfono. Para 2 a 4 opciones
visibles de entrada, `SegmentedControl`.

`onChange` recibe la misma forma que un `<select>`, así que el handler de siempre sigue andando.
`placeholder` se muestra mientras `value` es `""`, pero no es una opción elegible, y ninguna opción
puede tener `value=""`.

```jsx
<Field label="Grano" htmlFor="grano" required>
  <Select id="grano" options={["Soja", "Maíz", "Trigo"]} value={grano} onChange={(e) => setGrano(e.target.value)} />
</Field>
<Select placeholder="Elegir turno" options={turnos.map((t) => ({ value: t.id, label: t.patente }))} value="" />
```

No lo pongas dentro de un `Dialog`, y lo mismo vale para `TimePicker`: la lista se abre en `body` y el diálogo de ui-sdk está en la capa superior, así que quedaría detrás.
