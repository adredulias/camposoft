# Decisiones de implementación

Complementan la arquitectura y el modelo de datos unificado del MVP.

- **Estado del animal**: `activo`, `baja` o `externo`. El motivo de la baja (venta, muerte,
  faena, robo o pérdida, traslado) queda en `movimiento`, así no hace falta un estado por
  motivo. El modelo proponía `vendido` y `muerto` como estados.
- **Usuarios**: la tabla `perfil` usa el id de Supabase Auth (uuid) en lugar de un id entero.
  Se crea sola al dar de alta un usuario, sin rol.
- **Caravanas**: se guardan dos campos opcionales, `caravana_electronica` (única, 15
  caracteres) y `caravana_visual`, hasta confirmar si usan RFID de SENASA.
- **Validaciones en la base**: madre hembra, padre macho, madre nacida antes que la cría y
  sin ciclos en la genealogía. Las aplica un trigger, así valen también para la importación.
- **Historial**: un trigger registra en `animal_cambio` cada campo que cambia, con usuario y
  fecha. La baja aparece en el historial como cambio de estado.
- **Baja**: función `registrar_baja` que guarda el movimiento y cambia el estado en un solo
  paso, con los permisos del usuario que la llama.
- **Árbol**: función `arbol_genealogico(animal, generaciones)` que devuelve el animal, sus
  ancestros hasta N generaciones (3 por defecto) y sus crías directas.
- **Sin modo offline**: el service worker solo guarda la app, nunca datos de Supabase.
