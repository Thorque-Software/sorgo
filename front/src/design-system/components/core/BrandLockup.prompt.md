Use `BrandLockup` para poner la marca en cualquier pantalla, en vez de repetir el `<img>`
con la ruta del PNG. Sólo funciona sobre fondo oscuro: es la única variante de logo recibida.

```jsx
<div style={{ background: 'var(--ruta-900)', padding: 'var(--space-6)' }}>
  <BrandLockup height={30} />
</div>
```

`SidebarNav` ya coloca su propio lockup en el encabezado: no hace falta pasarle este componente.
