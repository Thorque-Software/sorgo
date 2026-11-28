Wrap every input in `Field` so labels, hints and errors stay consistent.

```jsx
<Field label="CTG" hint="11 dígitos, sin espacios" required htmlFor="ctg">
  <Input id="ctg" placeholder="10120548873" />
</Field>
```
