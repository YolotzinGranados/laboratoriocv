# Actualización V3 — sensibilidad y diagnóstico REST/WSS

Esta versión conserva el diseño y los módulos originales. Modo local predeterminado; **no existe envío automático de movimientos**. La validación remota es una solicitud REST individual al endpoint real, con confirmación explícita y solo para pruebas con el hardware físicamente desconectado. No constituye control físico seguro. No conecte hardware. El backend puede rechazar HTTP 409 antes de escribir en RDS y no emitir eventos de movimiento. Si se acepta HTTP 201, podría escribir en RDS; el cliente no puede garantizar que el backend rechace una petición. No usar la prueba REST si se exige cero escrituras bajo cualquier circunstancia. No se modifica CONTROL, backend o RDS en el código entregado.

## Procedimiento V3
1. Consulte salud, cargue catálogo real con JWT de control y confirme aislamiento físico; conecte WSS. Espere Autenticado. La sesión WSS puede seleccionar una unidad en el backend.
2. Marque Validación REST individual, calibre y rearme la simulación. Realice un gesto estable y vuelva a neutral. El botón de confirmación permite probar la última muestra durante 15 s, sin reproducción automática. Confirme el comando en el diálogo. Ante errores se desarma y exige nueva selección; no se reintenta POST. Al recibir indicación de hardware conectado se cierra WSS. No confiar en los indicadores como sustituto del aislamiento físico.
3. HTTP 409 es el resultado previsto con placa desconectada. HTTP y eventos WSS reales se muestran por separado. La coincidencia por vehículo, código, origen y hora es aproximada. Pongs no son movimientos. Si cambia de pestaña, el laboratorio cierra cámara y sesión; use un segundo dispositivo o ventanas visibles para la comprobación independiente.
4. Para mano izquierda: inclinación inicial 12°, salida 7°, eje dominante 1.5:1 cuando ambos ejes superan umbral. Diagonales cercanas se rechazan. Estabilidad 250 ms y pérdida 200 ms sin cambios. Puede ajustar sensibilidad entre 12° y 45°; al aplicar se desarma.
5. El botón STOP, ambos puños y el STOP por pérdida/conflicto actúan sobre el controlador local; no hay conducción remota automática. La prueba REST individual de DETENER es también manual y no garantiza detención física.

Pruebas: `npm test` (68 pruebas unitarias con dobles de red); no se realizaron pruebas reales con cámara, AWS, RDS ni WSS en esta revisión. Las instrucciones anteriores a V3 que indican bloqueo absoluto de escritura corresponden al modo local y a la versión anterior. No publique JWT.

---

# Laboratorio CV IoT — práctica independiente

Aplicación estática en español. HTML5, CSS3, Bootstrap 5.3.3, JavaScript ES modules, MediaPipe Tasks Vision 0.10.21 (JS y WASM fijados; modelo hand_landmarker float16 versión 1). No requiere instalar frameworks ni backend nuevo. Cámara local sin almacenamiento ni subida de video. **Modo LOCAL por diseño; ninguna acción de la interfaz escribe movimientos en AWS.**

## 1. Ejecutar en Windows
Extrae el ZIP, abre PowerShell en la carpeta `laboratorio-cv-iot`:
```powershell
python -m http.server 5500 --bind 127.0.0.1
```
Visita `http://localhost:5500` o `http://127.0.0.1:5500` en Chrome/Edge. No abras index.html con `file://`. Permite cámara y acceso a CDN/modelo (necesita internet la primera carga). Inicia cámara, comprueba etiqueta levantando una mano física cada vez; si no coincide, cierra cámara, activa la inversión de etiquetas y reinicia. Coloca ambas manos con palmas abiertas, izquierda apuntando hacia arriba y cómodamente orientada, pulsa Calibrar y conserva la posición hasta completar 8 fotogramas válidos. Habilita simulación. Conserva mano no activa neutra. Vuelve a neutral entre órdenes. Usa DETENER o Enter cuando el foco no está en un control de formulario. Cerrar cámara o pestaña libera tracks y el modelo.

## 2. Arquitectura y flujo
```text
getUserMedia → video → HandLandmarker VIDEO (máx. 15 FPS, fotogramas nuevos)
                     → Canvas (espejo) + etiquetas
                     → landmarks 21 × 2 / lateralidad
                     → features 3D → calibración → interpret (puro)
                     → CommandController (desarmado / neutral / candidato / activo / STOP)
                     → UI / consola LOCAL (sin escritura)

Diagnóstico explícito → ApiClient GET health / catálogo → UI
                     → WsClient WSS → validación / filtro / deduplicación → UI
Adaptador futuro → ApiClient.movement (denegado por defecto) + correlates (aproximada)
```

| Archivo | Responsabilidad |
|---|---|
| `index.html` | Interfaz accesible con controles etiquetados, estados y tabla |
| `assets/css/main.css` | Diseño responsivo, contraste, foco y vista de cámara |
| `assets/js/config.js` | Versiones, endpoints, alias y umbrales |
| `camera.js` | Permiso explícito, inicio/cancelación, liberación de tracks |
| `hand-tracker.js` | Inicialización asíncrona, detección VIDEO, FPS, etiquetas y Canvas |
| `gesture-engine.js` | Geometría pura, dedos, pinza, ejes, calibración, gestos |
| `command-controller.js` | Máquina determinista, STOP, neutral, pérdida, estabilidad |
| `api-client.js` | Fetch con timeout, validación JSON, JWT en memoria, contrato real |
| `ws-client.js` | Subprotocolos, estado inicial, heartbeat, filtro, backoff y correlación |
| `ui.js` | Render seguro con textContent, catálogo, consola de 80 líneas |
| `main.js` | Coordinación y ciclo de vida. No llama al adaptador de escritura |
| `tests/lab.test.js` | Pruebas de geometría, gestos, estados y red sintética |
| `docs/CONTRATOS.md` | Auditoría del ZIP y bloqueo real del backend |
| `docs/PRUEBAS.md` | Matriz, pasos y pendientes |
| `docs/INTEGRACION.md` | Seguridad, publicación e integración futura |
| `docs/resultados-pruebas.txt` | Salida real de Node test |
| `vercel.json` | Headers de seguridad para sitio estático |

## 3. Gestos propuestos
Medición: vector muñeca 0 → MCP 9; se corrige aspect ratio y se invierte X para que el gesto coincida con la vista espejo. Yaw = atan2(x,-y); pitch = atan2(z,hypot(x,y)). Z es estimación del modelo, no IMU real. Ángulos 3D aproximados usando MCP–PIP–punta de cada dedo; pinza = distancia 4–8 / promedio de longitud de palma 0–9 y ancho 5–17. No es una medición física calibrada. Lateralidad mínima 0.75, no es confianza del gesto. Los gestos necesitan ambas manos válidas; palma no activa neutra. Verifica empíricamente los signos de inclinación con tu cámara.

| Mano | Pose | Salida semántica |
|---|---|---|
| Izquierda | Pitch negativo respecto al centro | AVANZAR |
| Izquierda | Pitch positivo | RETROCEDER |
| Izquierda | Yaw negativo (vista espejo) | IZQUIERDA |
| Izquierda | Yaw positivo | DERECHA |
| Derecha | Índice extendido | SUBIR_BRAZO |
| Derecha | Índice y medio extendidos | BAJAR_BRAZO |
| Derecha | Cuatro dedos cerrados, pulgar extendido | ABRIR_PALA |
| Derecha | Pinza pulgar-índice | CERRAR_PALA |
| Derecha | Solo meñique extendido | LUZ |
| Derecha | Anular y meñique extendidos | SONIDO |
| Ambas | Puños simultáneos | DETENER inmediato |
| Ambas | Palmas neutras | Rearme local; STOP si había movimiento |

Umbrales iniciales: entrada inclinación 15°, salida 9°, dedos abiertos ≥140°, cerrados ≤130°; intervalo intermedio ambiguo. Pinza entrada ≤0.30, salida ≤0.42; puño con cuatro dedos cerrados y pulgar/palma <0.85, apertura con >1.05. Calibración de 8 muestras con dispersión ≤8°. Conflicto de dos comandos STOP inmediato; pérdida/ambigüedad 200 ms; estabilidad 250 ms. Ajusta estabilidad (250–1500 ms), pérdida (100–200 ms) e inclinación (15–45°) desde UI, desarmando al aplicar. Otros parámetros en config.js. La inferencia es síncrona y limitada a 15 FPS; no es un sistema en tiempo real duro, el navegador puede bloquearse. No garantiza STOP físico. Una futura integración debe tener watchdog del dispositivo independiente del navegador.

## 4. Contratos y diagnóstico
Ver `docs/CONTRATOS.md`. El JWT temporal se introduce solo en el navegador y no se almacena en localStorage, URL ni logs. Se puede obtener mediante el mecanismo de sesión existente o POST `/auth/login` desde Swagger en un equipo autorizado. No compartir tokens. El botón Consultar salud ejecuta GET; Cargar catálogo exige JWT. No se realiza login automático ni refresh de cookies; al expirar el token, cierra sesión WSS y pega uno nuevo. La sesión WSS real requiere autorización del usuario y confirmación de placa desconectada, pues selecciona la unidad activa del backend. No pulsar Conectar si hay hardware conectado. No usar extensiones que deshabiliten TLS/CORS.

## 5. Pruebas
Con Node.js 20+:
```powershell
npm test
```
Sin dependencias npm. Ver resultados incluidos y matriz manual. Las pruebas no acceden a AWS, RDS, cámaras físicas ni hardware. No se certifican los gestos reales sin probar con ambas manos frente a cámara.

## 6. Publicación
Crear un repositorio NUEVO y subir solo esta carpeta. Ver `docs/INTEGRACION.md` para Git y Vercel. Publicación no realizada: faltan destino/cuenta y autorización de despliegue. Los contratos pertenecen exclusivamente al ZIP suministrado.

## Referencias técnicas
- https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker/web_js
- https://developers.google.com/edge/api/mediapipe/js/tasks-vision.handlandmarker
- https://getbootstrap.com/docs/5.3/

## Ajuste de reconocimiento v2
La palma se considera abierta con al menos tres dedos extendidos. Un puño izquierdo dentro de la zona neutral permite mecanismos de la derecha, pero no conduce; ambos puños conservan STOP prioritario. Los patrones ambiguos de mecanismos siguen rechazados. El panel muestra ángulos por dedo, inclinaciones, pinza, pulgar y estado del controlador. Validación física pendiente.
