# 🚀 FitTracker — Instrucciones de Deploy

## Resumen de la Arquitectura

FitTracker es una **app estática** (HTML/CSS/JS puro, sin framework) que usa:
- **Supabase** para autenticación de usuarios (email/password) y base de datos (PostgreSQL)
- **OpenAI API** para análisis de comida y ejercicio con IA (cada usuario pone su propia API key)
- **localStorage** como cache local + **Supabase** como respaldo en la nube

No necesita backend/servidor Node.js. Es un sitio estático que se conecta directamente a Supabase desde el navegador.

---

## 📋 PARTE 1: Lo que el USUARIO debe hacer (Supabase)

### Paso 1: Crear cuenta en Supabase
1. Ve a **https://supabase.com** y haz clic en **"Start your project"**
2. Regístrate con tu cuenta de **GitHub** (es lo más fácil)
3. Una vez dentro, haz clic en **"New Project"**

### Paso 2: Crear el proyecto
1. **Organization**: Selecciona tu organización (se crea automáticamente)
2. **Name**: `fittracker`
3. **Database Password**: Pon una contraseña fuerte (guárdala, pero no la necesitas en la app)
4. **Region**: Elige **South America (São Paulo)** o la región más cercana a ti
5. Click **"Create new project"**
6. ⏳ Espera ~2 minutos a que se cree

### Paso 3: Crear la tabla en la base de datos
1. En el menú izquierdo, haz clic en **"SQL Editor"** (ícono de terminal/código)
2. Haz clic en **"New query"** (botón arriba)
3. Copia y pega **TODO** el contenido del archivo `schema.sql` del proyecto
4. Haz clic en **"Run"** (o Ctrl+Enter)
5. Deberías ver: **"Success. No rows returned"** ← eso está bien

### Paso 4: Configurar autenticación
1. En el menú izquierdo, haz clic en **"Authentication"**
2. Ve a **"Providers"** en el submenú
3. Verifica que **Email** está habilitado (viene activado por defecto)
4. **IMPORTANTE**: Ve a **"Authentication" → "Settings" → "Email"**
5. **Desactiva** "Confirm email" (toggle off) — esto permite registrarse sin confirmar email, más fácil para tu MVP
6. Click **"Save"**

### Paso 5: Copiar las credenciales
1. En el menú izquierdo, haz clic en **"Settings"** (ícono de engranaje, abajo)
2. Luego haz clic en **"API"** en el submenú
3. Copia estos dos valores:
   - **Project URL**: Se ve como `https://abcdefghij.supabase.co` — COPIA ESTO
   - **anon public key** (bajo "Project API keys"): Es una cadena larga que empieza con `eyJ...` — COPIA ESTO

### Paso 6: Pegar credenciales en config.js
Abre el archivo `config.js` del proyecto y pega tus valores:

```javascript
const CONFIG = {
    SUPABASE_URL: 'https://TU-ID-AQUI.supabase.co',     // ← Pega tu Project URL
    SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIs...',        // ← Pega tu anon public key
    VERSION: '1.0.0',
};
```

**¡LISTO!** Eso es todo lo que necesitas hacer en Supabase.

### Paso 7: Después del deploy
1. Abre tu app en el link de Replit (ej: `fitnesspall.replit.app`)
2. Verás la pantalla de **login** — haz clic en **"Crear cuenta"**
3. Registra tu email y contraseña
4. Una vez dentro, ve a **⚙️ Configuración**
5. Pega tu **OpenAI API Key** (la obtienes en https://platform.openai.com/api-keys)
6. Configura tus metas de calorías y proteína
7. **¡A usarla!** 🔥

---

## 🤖 PARTE 2: Lo que el AGENTE DE REPLIT debe hacer

### Contexto para el agente
Este es un proyecto de **sitio estático** (HTML/CSS/JS puro). No usa React, Vue, Next.js ni ningún framework. No necesita `npm install`, bundler, ni build step.

### Instrucciones para el agente:

1. **Servir como sitio estático**: Configura Replit para servir los archivos como un servidor de archivos estáticos. Puedes usar un simple servidor HTTP. Opciones:
   - `npx serve .` (la más simple)
   - Python: `python -m http.server 3000`
   - O configura un `.replit` file con un servidor estático

2. **Archivos del proyecto** (todos deben estar en la raíz):
   ```
   index.html        ← Página principal
   style.css         ← Estilos
   config.js         ← ⚠️ Credenciales Supabase (el usuario ya las llenó)
   db.js             ← Capa de datos
   supabase.js       ← Integración con Supabase
   auth.js           ← Login/registro
   ai.js             ← Integración OpenAI
   app.js            ← Lógica principal
   screens2.js       ← Pantallas
   gamification.js   ← Gamificación
   charts.js         ← Gráficos
   manifest.json     ← PWA config
   schema.sql        ← Solo referencia, no se usa en runtime
   ```

3. **NO necesita**:
   - `npm install` ni `package.json`
   - Build step
   - Variables de entorno del servidor
   - Base de datos local
   - Backend/API server

4. **Configuración de Replit (.replit)**:
   ```toml
   run = "npx -y serve . -l 3000 -s"
   
   [deployment]
   run = ["sh", "-c", "npx -y serve . -l 3000 -s"]
   deploymentTarget = "static"
   ```

5. **Puerto**: La app debe correr en el puerto que Replit asigne (generalmente 3000 o el que diga `$PORT`)

6. **HTTPS**: Replit provee HTTPS automáticamente, lo cual es necesario para:
   - La API de Web Speech (micrófono)
   - Service Workers (PWA)

7. **NO modificar ningún archivo JS/CSS/HTML** del proyecto. Todo está listo para funcionar, solo necesita ser servido como archivos estáticos.

---

## ❓ FAQ

### ¿Por qué Supabase y no PostgreSQL directo?
**Supabase = PostgreSQL + Auth + API REST + Row Level Security**, todo incluido y gratis. Si usaras PostgreSQL directo, tendrías que:
- Construir un backend en Express/Node
- Implementar auth con bcrypt + JWT
- Crear endpoints REST para cada operación
- Configurar CORS
- Eso multiplicaría el código por 5x

Con Supabase, la app se conecta directamente desde el navegador, sin necesitar backend.

### ¿Es seguro tener la anon key en el frontend?
Sí. La **anon key** de Supabase es una clave PÚBLICA diseñada para usarse en el frontend. La seguridad la provee **Row Level Security (RLS)** — cada usuario solo puede leer/escribir sus propios datos, sin importar si alguien ve la anon key.

### ¿Qué pasa si pierdo la conexión a internet?
La app sigue funcionando con los datos en localStorage. Cuando vuelva internet, los datos se sincronizan automáticamente.

### ¿Puedo tener múltiples usuarios?
¡Sí! Cada persona que se registre tiene sus datos completamente aislados. El único "costo" es que cada usuario necesita su propia OpenAI API Key.

### ¿Cuánto cuesta?
- **Supabase Free Tier**: 50,000 filas, 500MB storage, 50GB transfer — más que suficiente
- **Replit**: Plan gratuito o Hacker ($7/mes) para custom domain
- **OpenAI**: ~$0.01-0.05 por análisis de comida (gpt-4o-mini es muy barato)
