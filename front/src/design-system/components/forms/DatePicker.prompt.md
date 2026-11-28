Usá `DatePicker` en lugar de `<Input type="date">`: mismo `value` (`yyyy-mm-dd`, o `""`) y mismo
`onChange` (`e.target.value`), así que se cambia la etiqueta y nada más (sacá `type="date"`). Muestra la
fecha como `dd/mm/aaaa` y abre un calendario en castellano, con la semana desde el lunes. Es
controlado: guardá el valor en un estado.

```jsx
<Field label="Fecha de salida CPE" htmlFor="fecha-salida" required>
  <DatePicker id="fecha-salida" value={fecha} onChange={(e) => setFecha(e.target.value)} />
</Field>
```

No lo pongas dentro de un `Dialog`: el calendario se abre en `body` y el diálogo de ui-sdk está en la capa
superior, así que quedaría detrás.
