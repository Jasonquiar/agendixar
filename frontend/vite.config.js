import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// /api se reenvía al backend de Python (FastAPI en el puerto 8000).
// Así, con un solo puerto (5173) se puede compartir la app por un túnel de VS Code.
// En WSL, si el proyecto está en el disco de Windows (/mnt/c/...), Linux no recibe avisos de cambios
// en los archivos: se revisan cada cierto tiempo ("polling") para que la página se recargue al guardar.
const enWslSobreWindows = !!process.env.WSL_DISTRO_NAME && process.cwd().startsWith('/mnt/')

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    allowedHosts: true,
    proxy: { '/api': 'http://127.0.0.1:8000' },
    watch: enWslSobreWindows ? { usePolling: true, interval: 300 } : undefined,
  },
})
