# Cómo contribuir

🌐 **Español** · [English](CONTRIBUTING.md)

¡Gracias por querer sumar! Hay varias formas de ayudar, no hace falta programar.

## Pedir una función o reportar un error

- 💡 [Sugerir una función](https://github.com/Gyarull/backlog-manager/issues/new?template=feature_request.yml)
- 🐞 [Reportar un error](https://github.com/Gyarull/backlog-manager/issues/new?template=bug_report.yml)

Antes de abrir uno nuevo, buscá si ya existe y sumale un 👍: así se priorizan los pedidos.

## Principios del proyecto

Toda contribución tiene que respetar esto:

1. **El usuario decide.** El sistema sugiere; nunca cambia estados ni roles por su cuenta.
2. **Recomendaciones desde la biblioteca propia**, siempre con explicación.
3. **Privacidad**: sin servidores propios, sin analíticas, sin enviar datos a terceros.
4. **Vista limpia**: preferir pocas opciones claras antes que muchas.

## Desarrollo

```bash
npm install
npm run dev              # abre Chrome con la extensión (recarga en caliente)
npm run dev:firefox
npm test                 # tests contra fixtures, sin red
npm run typecheck
```

- La lógica pura va en `lib/` y lleva tests en `lib/__tests__/`.
- Los tests nunca usan la red: si necesitás una respuesta de Steam, grabala en `fixtures/steam/` (sin datos personales).
- Commits y PRs chicos, con una descripción de qué cambia y por qué.

## Licencia

Al contribuir aceptás que tu aporte se publique bajo la [licencia MIT](LICENSE) del proyecto.
