# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Biblioteca UP: gestor de libros y préstamos en Node.js para el taller básico Claude Code + Git. Quien trabaja aquí está aprendiendo: explica en español, con palabras sencillas.

## Comandos

- `npm test`: pruebas con `node:test` (base SQLite en memoria; no toca `datos/biblioteca.db`)
- Una sola prueba: `npm test -- --test-name-pattern="busca libros"`
- `npm run web`: página en http://localhost:3000. La corre la persona en su terminal; tú no la arranques (bloquea la base)
- `npm run cli -- listar` / `npm run cli -- buscar <texto>`: línea de comandos
- `npm run db:reiniciar`: borra la base de desarrollo. Solo si la persona lo pide

No hay dependencias ni `npm install`. Requiere Node 22.13+ (trae `node:sqlite`). Variables: `PUERTO` (página, 3000 por defecto) y `BIBLIOTECA_DB` (ruta de la base). CI (`.github/workflows/ci.yml`) corre `npm test` en cada push.

## Arquitectura

- `src/biblioteca.js`: toda la lógica (buscar, prestar, devolver, multas). Aquí se resuelven casi todos los issues
- `src/web/servidor.js`: API delgada sobre `Biblioteca` con `node:http`; `src/web/index.html` es la página, sin frameworks
- `src/cli.js`: otra capa delgada sobre `Biblioteca`
- `src/catalogo.js`: libros iniciales (se cargan solo si la tabla está vacía)
- `src/datos/`: SQLite y repositorio. **No lo modifiques** salvo que la persona lo pida expresamente
- `test/biblioteca.test.js`: pruebas; cada una crea `new Biblioteca(abrirRepositorio(':memory:'))`. Para probar la API, `crearServidor(biblioteca)` acepta esa misma biblioteca en memoria

## Cómo trabajamos

Directo en `main`, sin ramas:

1. **Pide** el cambio a Claude en modo plan (Shift+Tab hasta ver «plan mode on»). Lee el plan y apruébalo.
2. **Verifica:** `npm test` en verde, reinicia la página (Ctrl+C y `npm run web`) y compruébalo en el navegador.
3. **Guarda:**
   - Las dos primeras veces, a mano: `git status` → `git diff` → `git add` → `git commit` → `git push`.
   - Después de la «licencia para delegar», Claude hace el commit y tú lo verificas:

     ```bash
     git log --oneline -3      # ¿está el commit? ¿el mensaje tiene sentido?
     git show --stat HEAD      # ¿entraron los archivos correctos?
     git status                # ¿quedó algo sin guardar?
     ```

### ¿Algo salió mal? Cómo volver atrás

| Cuándo | Qué hacer |
| --- | --- |
| Antes del commit | `git restore <archivo>`, o `/rewind` en Claude |
| Después del commit | `git revert --no-edit HEAD` y `git push` |

## Al hacer cambios

- Para cambios de más de un archivo, usa modo plan y espera aprobación
- Primero la prueba que falla, luego el arreglo. Nunca cambies una prueba existente solo para que pase
- Cambios pequeños, limitados al issue. Corre `npm test` al terminar y muestra el resultado
- Si tocas `servidor.js`, recuerda reiniciar la página (Ctrl+C y `npm run web`)

## Git

- Un commit por issue
- No hagas commit ni push hasta que la persona lo pida
- Conventional Commits en español (`feat:`, `fix:`, `test:`, `docs:`…) y `Closes #N` en el cuerpo

## Estilo

ES modules, nombres en español en camelCase, comillas simples, punto y coma, 2 espacios. Los mensajes de error incluyen el dato que falló (p. ej. el ISBN).
