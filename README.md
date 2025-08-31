# Stremio IPTV Add-on (Argentina)

Add-on para Stremio que lee una lista M3U desde la variable de entorno `M3U_URL` y expone:
- **Catálogo** de canales (type `tv`) para navegar y buscar.
- **Stream handler** que devuelve la URL del canal.

## 🚀 Deploy rápido (Vercel)
1. Crea un nuevo proyecto en Vercel e importa este repositorio/carpeta.
2. En **Settings → Environment Variables**, agrega:
   - `M3U_URL` = URL de tu playlist M3U (por ejemplo: `https://www.m3u.cl/lista/AR.m3u`)
3. Deploy. Verás una URL pública del estilo `https://tuapp.vercel.app/manifest.json`.
4. En Stremio: **Complementos → Instalar desde URL** y pega esa URL del `manifest.json`.

## ▶️ Ejecución local
```bash
npm install
M3U_URL="https://www.m3u.cl/lista/AR.m3u" npm start
# Abre: http://localhost:7000/manifest.json
```

## ℹ️ Notas
- Este proyecto **no incluye** ninguna lista con derechos. Solo consume la M3U que tú definas.
- Si tu lista M3U incluye ESPN Premium y es válida, aparecerá y funcionará en Stremio.
- El cache de la M3U se actualiza cada 5 minutos.
