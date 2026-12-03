# Banquillo

App para entrenadores de fútbol base: plantilla, partidos, entrenos con asistencia, liga de la FVF (resultados, clasificación por jornada, actas) e informe del rival.

- **Web**: un único `index.html` (en `src/`, se junta con `npm run build`) servido por Vercel.
- **Cuentas y datos**: Supabase (usuario o correo + contraseña). Cada entrenador solo ve sus datos (RLS).
- **FVF**: `api/fvf.js` descarga las páginas públicas de la federación con caché compartida y pausas.
- **Claude**: `api/claude.js` hace el informe del rival si configuras `ANTHROPIC_API_KEY` (opcional).
- **Instalable**: es una PWA; desde Chrome/Edge se instala como app de escritorio y en el móvil desde el navegador.

## Puesta en marcha

### 1. Supabase
1. SQL Editor → New query → pega `supabase/schema.sql` → **Run**.
2. Authentication → Providers → Email → desactiva **Confirm email** (así se puede entrar con un nombre de usuario sin correo).
3. Project Settings → API Keys → copia la **secret key** (`sb_secret_…`). No la subas al repositorio.

### 2. Vercel
1. Add New → Project → importa este repositorio.
2. Environment Variables:

| Variable | Valor |
|---|---|
| `SUPABASE_URL` | `https://yeupxiifxtybwfqinbdl.supabase.co` |
| `SUPABASE_PUBLISHABLE_KEY` | la clave `sb_publishable_…` (la misma de `public/config.js`) |
| `SUPABASE_SECRET_KEY` | la clave `sb_secret_…` (solo aquí) |
| `ANTHROPIC_API_KEY` | opcional, para los informes con Claude |
| `ANTHROPIC_MODEL` | opcional (por defecto `claude-haiku-5-5`) |
| `CLAUDE_DAILY_LIMIT` | opcional, informes por usuario y día (40) |

3. Deploy. Las funciones van en París (`cdg1`), cerca de la FVF.

### 3. Supabase otra vez
Authentication → URL Configuration → **Site URL** = la dirección que te da Vercel (para los correos de recuperar contraseña).

### 4. Pasar los datos de la app antigua
En la app antigua (Claude): Ajustes → Copias de seguridad → **Guardar copia** (una por cada cuenta).
En la web nueva, con la cuenta correspondiente: Ajustes → Copias de seguridad → **Importar una copia**.

## Desarrollo
```
npm install
npm run build        # genera public/index.html desde src/
npx vercel dev       # web + funciones en local (necesita las variables de entorno)
```
El código de la app está en `src/` (`shell.html` + `head.js` + `logic.js` + `ui.js` + `actions.js`). No edites `public/index.html` a mano.

## Seguridad y datos
- La clave publishable va en el navegador a propósito; lo que protege los datos son las políticas de `schema.sql`.
- La caché de la FVF (`fvf_cache`) solo la toca el servidor con la secret key.
- Las actas incluyen nombres de menores: se guardan en la cuenta de cada entrenador y no se publican.
