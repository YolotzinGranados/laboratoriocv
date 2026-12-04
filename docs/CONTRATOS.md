# Auditoría del proyecto original (solo lectura)
Fuente: `Control-IoT-frontend-main (2).zip`, directorio `Control-IoT-frontend-main`, commit identificado por el comentario del ZIP `eaf7d8e406c109b1047e85535df86c85fcc0a63b`. No se ejecutó ni modificó ese código.

| Fuente | Hallazgo |
|---|---|
| `frontend/assets/js/config/app-config.js` | HTTPS `https://44.196.22.143:8000`, unidad 1, WSS `wss://44.196.22.143:8000/ws/vehiculos/1`. No se verificó la IP ni certificado actual. |
| `backend/app/main.py` | FastAPI 1.3.0; routers sin prefijo `/api/v1`; `/docs`, `/openapi.json` por defecto; `GET /health` ejecuta `db.ping()` y responde `{"estado":"ok","base_datos":"conectada"}`; CORS global fijo a `https://yolotzingranados.github.io`. |
| `backend/app/core/config.py` | Orígenes WSS por `FRONTEND_ALLOWED_ORIGINS`, valor predeterminado mismo GitHub Pages. |
| `backend/app/routers/auth.py`, `models/auth.py` | POST `/auth/login` `{email,password}`; respuesta `usuario`, `access_token`, `token_type`, `expires_in`, `csrf_token`. REST usa `Authorization: Bearer JWT`. Roles user/admin y acceso a la unidad. |
| `backend/app/routers/comandos.py`, `models/comando.py` | GET `/vehiculos/{id}/comandos`: lista de `{id_comando,id_vehiculo,nombre,codigo,descripcion,activo}`. ID y código son campos diferentes. |
| `backend/app/routers/estado.py`, `models/movimiento.py`, `services/movimiento_service.py` | POST `/vehiculos/{id}/movimientos` con `{id_comando,origen}`; HTTP 201 tras COMMIT y notificación; requiere placa seleccionada y lista; sin placa, 409 antes de la escritura. |
| `backend/app/websocket/router.py`, `eventos.py`, `websocket_manager.py` | WSS con subprotocolos `['bearer',JWT]`; espera `estado_inicial`; texto `ping` / evento `pong`; selección activa de placa durante conexión; eventos por vehículo. |
| `frontend/docs/API_CONTRACT.md` | Documentación de respaldo: códigos 4401/4403/4404, roles y eventos. |
| `frontend/assets/js/domain/command-catalog.js`, `ui/controls-view.js` | Alias de desplazamiento y brazo/pala; aparecen luces y sonido en interfaz, no garantiza catálogo vigente. |

## Catálogo histórico parcial (NO usar como catálogo vivo)
`backend/script/vehiculo_iot_comandos.sql` contiene solo cinco registros históricos de la unidad 1:

| ID | Nombre | Código |
|---:|---|---:|
|1|RETROCEDER|2|
|2|SUBIR_BRAZO|5|
|3|DETENER|9|
|5|BAJAR_BRAZO|6|
|7|GIRAR_DERECHA|4|

No se deducen los ID ni los códigos faltantes. La UI muestra asociaciones semánticas propuestas, no confirmadas hasta cargar GET real. Si hay alias múltiples, comando inactivo o ausencia, queda no disponible.

## JSON de escritura y evento
Ejemplo estructural basado en el dump histórico, no envío ejecutado:
```json
{"id_comando":7,"origen":"CV_LAB"}
```
Respuesta 201: `id_vehiculo`, `id_comando`, `comando`, `codigo`, `origen`, `fecha_hora`, `estado` (objeto del modelo EstadoOut), `clientes_notificados`.
Evento `movimiento`: `tipo`, `id_vehiculo`, `comando`, `codigo`, `id_comando`, `origen`, `marca_temporal` UTC, `event_id`. El event_id no viene en la respuesta HTTP. Correlación aproximada por unidad, ID, código, nombre, origen, ventana de 8 s; no prueba causalidad. Los eventos de DEMO son distintos. La conexión WSS puede generar `dispositivo_offline`, `dispositivo_configurando`, `dispositivo_listo`, `dispositivo_desvinculado` sin marca temporal. No confundir `estado_inicial.conectado` con una orden ejecutada.

## Bloqueos
- El POST exige placa lista, aun DETENER. Sin hardware no habrá 201 ni movimiento WSS real por este endpoint.
- Abrir WSS modifica la selección activa del backend, incluso en un cliente observador. No abrirlo si hay placa conectada; la UI exige confirmación humana de aislamiento y no conecta automáticamente.
- El código CORS no incluye localhost ni Vercel. Solo el administrador puede confirmar la configuración real o autorizar un origen en una fase posterior. No cambiarlo ni usar proxy de evasión en esta práctica.
- No se verificaron certificado TLS, IP actual, JWT ni catálogo vivo. No se requiere enviar credenciales por chat.
