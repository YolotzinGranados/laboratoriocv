# Laboratorio CV V4 — sin credenciales
Aplicación independiente. Conserva los gestos y sensibilidad V3 (12°, histéresis 7°, 250 ms de estabilidad, 200 ms de pérdida), diseño y STOP local. No envía órdenes al vehículo. No usa cámara remota, tokens ni secretos.

## Frontend
Copia los archivos del parche sobre V3 (no borres los otros módulos). `npm test`; `python -m http.server 5500` para cámara local; en producción usa https://laboratoriocv.vercel.app. Actualiza GitHub y Vercel. Diagnóstico GET /health automático y catálogo opcional; WebSocket de simulación dedicado. Sin instalar el complemento, WSS y catálogo mostrarán error/no disponible; cámara y modo local siguen utilizables. El archivo config.js fija la IP original. El servidor opcional solo autoriza el origen Vercel.

## Complemento FastAPI opcional (no sustituye CONTROL)
1. Haz copia de app/main.py en EC2. Copia backend-opcional/laboratorio_cv.py a backend/app/routers/laboratorio_cv.py (no al repositorio frontend si no lo deseas).
2. En app/main.py, **antes** del bloque final app = CORSMiddleware(...), agrega:
```python
from app.routers import laboratorio_cv
app.include_router(laboratorio_cv.router)
```
3. Conserva CORS actual (incluyendo https://laboratoriocv.vercel.app). No cambies JWT ni rutas existentes. Detén Uvicorn con Ctrl+C; en su terminal PowerShell, antes de tu comando habitual de arranque, ejecuta `$env:CV_LAB_ENABLED = '1'`. Opcional: `$env:CV_LAB_PUBLIC_CATALOG = '1'` solamente si autorizas publicar ID, nombre, código y estado activo de comandos de unidad 1. Por defecto catálogo anónimo deshabilitado. No hay autenticación; Origin no es identidad y clientes no navegador pueden falsificarlo. Limita conexiones en infraestructura si expones públicamente. No se consulta RDS desde el WSS ni se comparte telemetría de otros usuarios.
4. Reinicia Uvicorn con los certificados habituales. Abre Vercel; comprueba API, WSS “Conectado · laboratorio”. El canal devuelve exclusivamente al mismo cliente una confirmación de gesto simulado con hora e ID. No es un evento de CONTROL ni un POST de movimiento. Para observarlo usa DevTools > Network > WS > Messages. Un cliente externo puede probar su propia sesión con Origin exacto, no recibe eventos del navegador. No se publican eventos físicos. El endpoint de movimientos sigue protegido con JWT.
5. Para revertir, detén Uvicorn, elimina las variables CV_LAB_ENABLED y CV_LAB_PUBLIC_CATALOG y reinicia, o retira el include_router. No hace falta migración.

## Pruebas
`npm test` ejecuta las pruebas sintéticas originales y del canal aislado. Validación física de cámara, despliegue AWS y Vercel pendientes. No se afirma ejecución física ni aceptación HTTP de movimiento. El contrato histórico se conserva en docs/CONTRATOS.md; sus rutas autenticadas no se alteran. Las guías V3 en docs son históricas y no aplican al flujo anónimo V4.
