# Publicación, verificación remota e integración futura

## Git / Vercel (proyecto NUEVO)
En la carpeta extraída, no en CONTROL:
```powershell
git init
git add .
git commit -m "Laboratorio CV IoT independiente"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/TU_REPOSITORIO_NUEVO.git
git push -u origin main
```
Crea el repositorio vacío previamente, por ejemplo `laboratorio-cv-iot`. Vercel > Add New > Project > importar ese repositorio > Framework Preset Other, directorio raíz `.`, sin build command, output `.` (sitio estático), Deploy. Alternativamente `npx vercel --prod` desde la carpeta nueva, inicia sesión y crea proyecto nuevo (no enlazar a CONTROL). Verificar HTTPS y permiso cámara. No se han hecho estas acciones en tu cuenta. No hay secretos ni variables Vercel necesarias.

## Cliente WSS independiente — únicamente en entorno aislado
La ruta de navegador selecciona el vehículo activo incluso si el cliente solo escucha. **Confirma físicamente que la placa esté desconectada** y que no interrumpas otro usuario. Usa el JWT temporal de un perfil user/admin autorizado. En Postman, nueva solicitud WebSocket, URL `wss://44.196.22.143:8000/ws/vehiculos/1` (o URL vigente confirmada), configura `Sec-WebSocket-Protocol: bearer, TU_JWT` en headers si la versión de Postman lo permite; si dispone de campo de subprotocolos, introduce dos valores `bearer` y JWT. No usar query string ni enviar token como JSON. No compartir capturas del token. Conectar y esperar `estado_inicial`; enviar texto `ping` y observar `pong`. Si la herramienta no permite subprotocolos, usa el script existente `backend/scripts/ws_probe.py` si está disponible en tu instalación original o un cliente independiente compatible. No se ejecutó Postman aquí.

La API del ZIP solo acepta movimientos cuando el ESP8266 ha confirmado configuración; por tanto el criterio 201 + evento WSS de cada gesto no puede cumplirse bajo la restricción actual. No simular una placa ni sortear el chequeo. Pruebas sintéticas verifican el contrato, no el backend real. El evento `movimiento` puede provenir de otra aplicación; se muestra como recibido, no como ejecutado localmente.

## Integración posterior en CONTROL (no aplicada)
1. Importar `gesture-engine.js` y `command-controller.js` como dominio reutilizable; preservar funciones puras y pruebas. Cambiar config mediante parámetros y usar adaptadores existentes de CONTROL para evitar duplicación de auth/catálogo/WSS. Compartir una sola sesión WSS por unidad; el laboratorio no debe competir por la selección activa.
2. Verificar catálogo de la unidad con GET y exigir DETENER disponible. No hardcodear ID/código. Conservar distinción `gesture` / `request` / `HTTP 201` / `WSS real` / ejecución física desconocida. `ApiClient.movement` solo es un adaptador de referencia; requiere una política de autorización explícita y no se llama desde la UI. `correlates` usa ventana temporal, ID/código/origen y no prueba causalidad; usar ID de correlación extremo a extremo si el backend futuro lo soporta.
3. En la fase autorizada de integración, implementar orquestador de escritura con una única orden en vuelo, STOP prioritario, cancelación lógica, prohibición de reenvíos tras reconectar, gestión de carreras de respuestas y reconfirmación neutral. No habilitar si API/WSS no están saludables o si sesión/dispositivo no están listos. Si hay pérdida de canal, desarmar y tratar de emitir STOP solo por canal autorizado disponible, sin reintentos de movimientos. No afirmar que abortar fetch cancela ejecución del servidor.
4. Validar hardware y watchdog independiente, límites físicos, timeout en dispositivo y arbitraje entre clientes. El navegador no garantiza detención en tiempo real. El laboratorio no implementa el orquestador remoto de escritura porque su ejecución está prohibida en esta fase.
5. Autorizar el origen exacto de Vercel en CORS y WSS por el administrador del backend cuando se permita modificarlo. Validar certificado TLS confiable y evitar IP con certificado no coincidente. No usar proxies de evasión ni desactivar seguridad.

## Checklist de seguridad
- [x] Local desarmado al inicio; sin POST de movimiento desde UI.
- [x] No acceso a MySQL, no claves AWS/RDS, no secretos incluidos.
- [x] Cámara sin audio, grabación, almacenamiento ni envío; solo descargas de dependencias/modelo.
- [x] JWT temporal solo memoria/entrada de contraseña; sin localStorage ni query; borrado en desconexión/ocultar página.
- [x] HTTPS/WSS obligatorios para adaptadores; CORS no evadido; WSS no automático.
- [x] Datos remotos con textContent; consola acotada.
- [x] Cierre, fallo, pérdida y STOP local; no reenvío tras reconexión.
- [ ] Confirmar origen desplegado, TLS, disponibilidad AWS, catálogo real y autorización del usuario.
- [ ] Validar manos reales, latencia, lateralidad, ergonomía y permisos en dispositivos objetivo.
- [ ] Antes de control físico, verificar watchdog y política remota completa.

Dependencias CDN están fijadas por versión, pero no se verificó disponibilidad real ni integridad criptográfica de todos sus archivos en este entorno. Para producción, auditar y alojar versiones verificadas del runtime, WASM y modelo en el propio origen; proteger tokens frente a scripts de terceros. La publicación no autoriza control real.
