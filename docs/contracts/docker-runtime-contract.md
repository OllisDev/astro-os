# Contrato de runtime — WSL2 + Docker Compose

- **Ubicación del repo:** dentro del sistema de archivos Linux de WSL2 (nunca en `/mnt/c/...` para evitar degradación de _watchers_ y _mounts_).
- **Servicio web:** build multi-stage (`node` → `nginx:alpine`), exponiendo únicamente `8080:80`.
- **Caché y SPA:** Nginx debe aplicar `try_files $uri $uri/ /index.html;` y cabecera `no-cache` solo si se itera sobre `tracks.json` en local.
- **Criterio de salud:** `curl -I http://localhost:8080` devuelve `HTTP/1.1 200 OK` y `GET /` sirve el HTML sin errores de MIME.
