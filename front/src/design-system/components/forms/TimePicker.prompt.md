Usá `TimePicker` en lugar de `<Input type="time">`: mismo `value` (`hh:mm`) y mismo `onChange`. Es un
`Select` con las horas del día cada `step` minutos (15 por defecto). Si el valor guardado no cae en el
paso (07:42), aparece igual en la lista. Para la hora exacta de una CPE, `step={5}` o `step={1}`.

```jsx
<Field label="Apertura" htmlFor="apertura" required>
  <TimePicker id="apertura" value={apertura} onChange={(e) => setApertura(e.target.value)} />
</Field>
```
