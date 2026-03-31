# CarWash SaaS

Sistema de gestión todo-en-uno para lavaderos de autos. Construido con Next.js 14, Supabase y Tailwind CSS.

---

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Framework | Next.js 14 (App Router) |
| Base de datos | Supabase (PostgreSQL + Auth + RLS) |
| Estilos | Tailwind CSS |
| Pagos | Bancard vPOS 2.0 |
| Emails | Resend |
| Notificaciones | Twilio (WhatsApp / SMS) |
| Deploy | Vercel |
| Cron jobs | Vercel Cron |

---

## Módulos del sistema

| Módulo | Planes |
|---|---|
| Dashboard | Todos |
| Caja / POS | Todos |
| Servicios | Todos |
| Clientes | Todos |
| Agenda | Pro / Enterprise |
| Empleados + Comisiones | Pro / Enterprise |
| Reportes | Pro / Enterprise |
| Notificaciones (WhatsApp / Email / SMS) | Pro / Enterprise |
| Contabilidad | Pro / Enterprise |
| Inventario | Enterprise |
| Sucursales | Enterprise |

---

## Estructura del proyecto

```
carwash_saas/
├── src/
│   ├── actions/          # Server Actions (auth, tenants, usuarios, perfil, comisiones, etc.)
│   ├── app/
│   │   ├── (auth)/       # Login, registro, recuperar contraseña, checkout, invitaciones
│   │   ├── (saas-admin)/ # Panel super admin (/admin)
│   │   ├── (tenant)/     # Panel de cada lavadero (/t/[slug]/...)
│   │   ├── api/          # Route handlers (pagos, cron, notificaciones, auth)
│   │   └── page.tsx      # Landing page
│   ├── components/       # Componentes reutilizables (sidebar, perfil, etc.)
│   ├── context/          # TenantContext (módulos activos, rol, etc.)
│   └── lib/              # Supabase, Bancard, Pagopar, email, crypto, provisioning
├── supabase/
│   ├── migrations/       # 001–013: esquema completo de la DB
│   └── seed.sql          # Planes, módulos y módulos por plan
├── vercel.json           # Cron job diario de facturación
└── .env.local.example    # Variables de entorno de ejemplo
```

---

## Configuración inicial

### 1. Clonar el repositorio

```bash
git clone https://github.com/tu-usuario/carwash-saas.git
cd carwash-saas
npm install
```

### 2. Variables de entorno

Copiá el archivo de ejemplo y completá los valores:

```bash
cp .env.local.example .env.local
```

Variables requeridas:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Bancard
BANCARD_PRIVATE_KEY=tu-private-key
BANCARD_PUBLIC_KEY=tu-public-key
BANCARD_BASE_URL=https://vpos.infonet.com.py
PAYMENT_ENCRYPTION_KEY=64-caracteres-hex

# Modo bypass (solo desarrollo, sin Bancard real)
BANCARD_BYPASS=true

# Emails
RESEND_API_KEY=re_xxxxxxxxxxxx
EMAIL_FROM=noreply@tudominio.com

# Cron jobs
CRON_SECRET=genera-con-openssl-rand-hex-32

# Notificaciones (opcional)
TWILIO_ACCOUNT_SID=ACxxxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxxxx
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
```

### 3. Base de datos

En el **SQL Editor de Supabase**, ejecutar las migraciones en orden:

```
supabase/migrations/001_plans_modules.sql
supabase/migrations/002_tenants.sql
supabase/migrations/003_users_profiles.sql
supabase/migrations/004_tenant_data.sql
supabase/migrations/005_rls_policies.sql
supabase/migrations/006_notificaciones.sql
supabase/migrations/007_contabilidad.sql
supabase/migrations/008_tenant_billing.sql
supabase/migrations/009_payment_intents.sql
supabase/migrations/010_user_invitations.sql
supabase/migrations/011_update_plan_prices.sql
supabase/migrations/012_comisiones.sql
supabase/migrations/013_trial.sql
```

Luego ejecutar el seed:

```
supabase/seed.sql
```

### 4. Crear el superadmin

En **Supabase → Authentication → Users → Add user**, crear el usuario con email y contraseña. Luego en SQL Editor:

```sql
UPDATE profiles
SET is_saas_admin = true, full_name = 'Super Admin'
WHERE id = 'UUID-DEL-USUARIO';
```

### 5. Iniciar el servidor

```bash
npm run dev
```

Acceder a `http://localhost:3000`

---

## Flujo de registro y prueba gratuita

```
Landing → Registro (sin tarjeta) → 3 días de prueba gratuita
    ↓
Banner de alerta en el dashboard según días restantes
    ↓
Al vencer → Cron suspende la cuenta automáticamente
    ↓
Usuario paga con Bancard → Cuenta activa por 1 mes
    ↓
Cron envía recordatorios 7, 3 y 1 día antes del vencimiento
```

---

## Deploy en Vercel

### 1. Subir a GitHub

```bash
git remote add origin https://github.com/tu-usuario/carwash-saas.git
git branch -M main
git push -u origin main
```

### 2. Conectar con Vercel

1. Ir a [vercel.com](https://vercel.com) → **Add New Project**
2. Importar el repositorio de GitHub
3. Vercel detecta Next.js automáticamente → click en **Deploy**

### 3. Variables de entorno en Vercel

En **Settings → Environment Variables**, agregar todas las del `.env.local` cambiando:

```
NEXT_PUBLIC_APP_URL=https://tu-dominio.vercel.app
BANCARD_BYPASS=false
```

### 4. Supabase — URLs de autenticación

En **Supabase → Authentication → URL Configuration**:

- **Site URL:** `https://tu-dominio.vercel.app`
- **Redirect URLs:** `https://tu-dominio.vercel.app/api/auth/callback`

### 5. Deploy automático con cada push

Una vez conectado, cada `git push` a `main` hace deploy automático:

```bash
git add -A
git commit -m "feat: descripción del cambio"
git push origin main
# → Vercel detecta el push y despliega en ~1 minuto
```

---

## Cron job de facturación

Configurado en `vercel.json` — se ejecuta todos los días a las 8:00 AM:

```json
{
  "crons": [{ "path": "/api/cron/billing", "schedule": "0 8 * * *" }]
}
```

Acciones que realiza:
- Suspende trials vencidos y envía email de suspensión
- Envía recordatorio 1 día antes del fin del trial
- Suspende cuentas activas con pago vencido hace más de 3 días
- Envía recordatorios de pago a 7, 3, 1 y 0 días del vencimiento

---

## Integración de pagos

### Bancard vPOS 2.0 (activo)
- Token: `MD5(private_key + shop_process_id + amount + currency)`
- Checkout mediante iframe embebido
- Confirmación por polling desde el cliente

### Pagopar (preparado, inactivo)
- Documentado en `src/lib/pagopar.ts`
- Token: `SHA-512(private_key + public_key + amount + order_id)`
- Checkout por redirect
- Confirmación por webhook IPN

Para activar Pagopar, seguir los pasos comentados en `src/lib/pagopar.ts`.

---

## Comandos útiles

```bash
npm run dev          # Servidor de desarrollo
npm run build        # Build de producción
npm run lint         # Verificar errores de TypeScript/ESLint

# Generar PAYMENT_ENCRYPTION_KEY o CRON_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
