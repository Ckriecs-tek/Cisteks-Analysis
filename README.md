# Cisteks Studio Analysis v1.0

Plataforma de análisis y reseñas estilo Steam con **7 categorías** (Videojuegos, Películas, Series, Libros, Tiendas, Restaurantes y Páginas Web), búsqueda en internet con Gemini, servidor comunitario en tiempo real con Firebase y sincronización con cuenta Google en Web, Móvil y Escritorio.

URL Pública Compartida: `https://ais-pre-2usoybhwqg3fbmqkbm7gwc-952930149797.us-east1.run.app`

---

## Cómo descargar el `.EXE`, `.APK` e `iOS`

### Opción 1: Desde GitHub (Automático — sin instalar compiladores en tu PC)

Este repositorio incluye el flujo automático `.github/workflows/release-v1.yml`:

1. Sube este proyecto a tu repositorio de **GitHub** en la rama `main` (o crea una etiqueta `v1.0.0`).
2. Entra en tu repositorio → pestaña **Actions** → **Build & Release v1.0 (APK, EXE e iOS)**.
   - Si no ejecutó solo, pulsa **Run workflow**.
3. Cuando termine, descarga el instalador que necesites en **Artifacts** (al final de la ejecución) o en **Releases** (si publicaste una etiqueta `v*`):
   - **Android (`.apk`)**: descarga **`cisteks-android-apk`**, descomprime el ZIP e instala `Cisteks-Studio-Analysis-v1.0.apk` en tu teléfono.
   - **Windows (`.exe`)**: descarga **`cisteks-windows-exe`** y abre el instalador (`Setup`) o el `.exe` portable en Windows 10/11.
   - **iOS (iPhone / iPad)**: descarga **`cisteks-ios-build`** (compilación sin firmar para Xcode/simulador). Si deseas usarlo hoy en iPhone sin Mac ni cuenta Apple Developer, ábrelo en **Safari → Compartir → Agregar a inicio** (PWA).

Para generar un Release automático con etiqueta desde Git:

```bash
git tag v1.0.0
git push origin v1.0.0
```

---

### Opción 2: Directamente desde la Aplicación (Sin usar GitHub)

Abre la app y entra al botón **`.EXE / Móvil`** (en el menú móvil o barra superior):

- **Windows (`.EXE`)**:
  - Pulsa **Descargar Kit Electron .EXE (.zip)**, descomprímelo en Windows y haz doble clic en `COMPILAR_EXE_WINDOWS.bat` (requiere Node.js 18+). Se crearán el instalador y el `.exe` portable en `dist/`.
  - También puedes bajar **App Directa (.cmd)** para abrirla como ventana limpia inmediata en Windows sin compilar.
- **Android e iOS en tu celular ahora mismo (PWA)**:
  - Pulsa **Instalar App** en Chrome/Edge (Android/Windows) o en iPhone abre en **Safari → Compartir → Agregar a inicio**.
- **Android Studio / Xcode local**:
  - Pulsa **Descargar Kit APK + iOS (.zip)** para obtener los proyectos `android/` e `ios/` configurados con `com.cisteks.studioanalysis` y ejecutar `npm run cap:android` o `npm run cap:ios`.
