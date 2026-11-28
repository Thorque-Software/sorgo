Use `Card` to group anything on a page. Never nest cards; use a divider instead.

```jsx
<Card title="Papeles del camión" subtitle="Vencen en los próximos 30 días" actions={<Button variant="secondary" size="sm">Ver todos</Button>}>
  …
</Card>
```

Pass `padded={false}` when the body is a `Table` so rows reach the card edge.
