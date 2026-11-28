Use `BrandLockup` para poner la marca en cualquier pantalla, en vez de repetir el `<img>`
con el SVG. Es un escudo de ruta más el nombre; con `inverse` el texto va en blanco, para fondos verdes u oscuros.

```jsx
<div style={{ background: 'var(--ruta-700)', padding: 'var(--space-6)' }}>
  <BrandLockup height={30} inverse />
</div>
```

`SidebarNav` ya coloca su propio lockup en el encabezado: no hace falta pasarle este componente.
