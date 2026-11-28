Use `Toast` to confirm a completed action; never for errors the user must fix (use `Alert`).

```jsx
<Toast message="Viaje guardado" action="Ver viaje" onAction={verViaje} onClose={dismiss} />
```
