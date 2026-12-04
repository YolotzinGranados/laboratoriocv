# Matriz de verificación

Automatizadas: `npm test`, salida adjunta en `resultados-pruebas.txt`. Las pruebas del intérprete usan rasgos sintéticos de cada gesto y las de geometría usan landmarks sintéticos de 21 puntos; no equivalen a reconocimiento con manos reales. REST/WSS usan dobles de prueba, no conexiones reales.

| Caso manual | Procedimiento | Esperado |
|---|---|---|
| Cámara | Abrir localhost, conceder permiso | video espejo, 21 puntos y conexiones por mano; no envío de video |
| Lateralidad | Levantar una mano cada vez | etiqueta coincide físicamente; si no, cerrar y usar inversión explícita |
| Calibración | Ambas palmas abiertas, 8 frames estables | centro calibrado; simulación todavía desarmada |
| 11 comandos | Ejecutar cada fila de la tabla del README; entre comandos volver a neutral | gesto, comando local y log; HTTP No enviado; ningún WSS ficticio |
| Estabilidad | Cambiar gesto antes de 250 ms | no se emite movimiento |
| Histéresis | Acercarse al umbral y regresar lentamente | no oscila dentro de la banda de histéresis |
| Pérdida de mano | Quitar una mano durante movimiento simulado | STOP después de 200 ms de pérdida observada; sin repetición |
| Conflicto | Inclinar izquierda y activar mecanismo derecho | STOP inmediato, rearme neutral |
| Puños / botón / Enter | Durante movimiento local | STOP prioritario, sin nuevo movimiento hasta neutral |
| Desconexión cámara | Desconectar webcam, cerrar cámara o pestaña | STOP local si activo, desarmado y liberación tracks |
| Página oculta | Cambiar pestaña | cámara y WSS cerrados, token borrado, desarmado |
| Salud | Consultar endpoint autorizado | 200 con JSON contrato: API disponible, RDS conectada; si error, sin verificar |
| Catálogo | Pegar JWT válido, consultar | solo asociaciones únicas y activas; si 401/403 o CORS, error visible |
| WSS sin confirmación | Pulsar Conectar sin marcar aislamiento | bloqueado, sin conexión |
| WSS aislado | Solo con placa desconectada y autorización del titular, JWT válido | handshake bearer, estado inicial, ping/pong; cierre/error desarma |
| Cliente independiente | Usar Postman/extensión con protocolos bearer, JWT (ver INTEGRACION) | estado inicial en ambos; no se debe emitir orden de movimiento |
| Rechazo HTTP 409 | Validación con doble de prueba; no enviar POST vivo en esta entrega | no se simula 201, no se inventa evento |
| Vercel | Importar repositorio independiente y abrir HTTPS | modo local disponible; cámara con permiso; CORS real puede bloquear diagnóstico |

Estado de casos con webcam física, AWS, Postman y Vercel: **pendientes**. Para documentar evidencia, captura estado inicial, calibración, 11 resultados locales, STOP por pérdida/conflicto y el diagnóstico real (sin credenciales). Nunca interpretes `movimiento` WSS como confirmación del motor.

## V3
68 pruebas unitarias ejecutadas. Cinco nuevas: sensibilidad, eje dominante horizontal y vertical, diagonal ambigua, histéresis por eje. Prueba manual pendiente: iniciar desarmado; validar salud/catálogo/WSS; confirmar aislamiento; habilitar validación manual, calibrar, armar, reconocer gesto, retornar a neutral y confirmar REST. Verificar que 409 no genere éxito ni evento inventado; confirmar que desconexión deshabilita validación y no reenvía. Probar STOP local, reconexión y caducidad de la muestra. No usar hardware. No se ejecutó esta prueba contra AWS.
