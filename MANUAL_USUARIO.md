# Manual de Usuario — CarWash SaaS

Guía completa para dueños y empleados de lavaderos que usan la plataforma.

---

## Índice

1. [Registro y período de prueba](#1-registro-y-período-de-prueba)
2. [Iniciar sesión](#2-iniciar-sesión)
3. [Dashboard](#3-dashboard)
4. [Caja / POS](#4-caja--pos)
5. [Servicios](#5-servicios)
6. [Agenda de turnos](#6-agenda-de-turnos)
7. [Clientes](#7-clientes)
8. [Empleados y comisiones](#8-empleados-y-comisiones)
9. [Inventario](#9-inventario)
10. [Reportes](#10-reportes)
11. [Contabilidad](#11-contabilidad)
12. [Notificaciones al cliente](#12-notificaciones-al-cliente)
13. [Equipo — usuarios y roles](#13-equipo--usuarios-y-roles)
14. [Mi perfil y plan](#14-mi-perfil-y-plan)
15. [Sucursales](#15-sucursales)

---

## 1. Registro y período de prueba

### Crear una cuenta nueva

1. Ir a la página principal del sistema
2. Hacer click en **"Probar 3 días gratis"**
3. Completar el formulario:
   - Elegir un plan (Básico, Pro o Enterprise)
   - Nombre del negocio (ej: "Lavadero San Roque")
   - Tu nombre completo
   - Teléfono (opcional)
   - Email y contraseña
4. Hacer click en **"Comenzar prueba gratuita — 3 días"**
5. El sistema crea tu cuenta automáticamente y te lleva al panel

> **Sin tarjeta requerida.** Durante los 3 días de prueba tenés acceso completo al plan elegido.

### Banner de período de prueba

Mientras estés en prueba, verás un banner en la parte superior del panel:

- 🟡 **Amarillo** — Quedan 3 días
- 🟠 **Naranja** — Quedan 2 días
- 🔴 **Rojo** — Queda 1 día o vence hoy

Al hacer click en **"Activar plan →"** podés pagar con tarjeta para continuar.

### Activar el plan (al vencer el trial)

1. Ir a **Mi perfil** (esquina inferior izquierda del menú)
2. En la sección **Plan y facturación**, elegir el plan
3. Hacer click en **"Cambiar a este"**
4. Completar el pago con tarjeta a través de Bancard
5. La cuenta queda activa por 30 días

---

## 2. Iniciar sesión

1. Ir a la página del sistema → **"Iniciar sesión"**
2. Ingresar email y contraseña
3. Click en **"Ingresar"**

### Olvidé mi contraseña

1. En la pantalla de login, hacer click en **"¿Olvidaste tu contraseña?"**
2. Ingresar tu email
3. Revisar el correo y hacer click en el enlace recibido
4. Ingresar una nueva contraseña

---

## 3. Dashboard

Pantalla principal con resumen del negocio del día.

**Información visible:**
- Ingresos del día
- Cantidad de tickets cobrados
- Nuevos clientes
- Tickets pendientes
- Gráfico de ingresos de la semana
- Últimas ventas

---

## 4. Caja / POS

El punto de venta para registrar cobros en el día a día.

### Cobrar un servicio

1. Ir a **Caja / POS**
2. Seleccionar el **tipo de vehículo** (Sedán, SUV, Pickup, etc.)
3. Ingresar la **patente** del vehículo (opcional)
4. Seleccionar el **empleado** que atiende (para comisiones)
5. Hacer click en los **servicios** que se realizaron — se agregan al ticket
6. Si hay un combo, seleccionarlo desde la sección **Combos**
7. Aplicar **descuento** si corresponde (en guaraníes)
8. Ingresar el **contacto del cliente** si querés enviar notificación (teléfono o email)
9. Elegir el **método de pago** (Efectivo / Tarjeta / Transferencia)
10. Hacer click en **"Cobrar"**

### Pantalla de éxito post-cobro

Después de cobrar aparece una pantalla con:
- Número del ticket y total cobrado
- Botones para **avisar al cliente** por WhatsApp, Email o SMS (si el módulo está activo)
- Botón **"Nueva venta"** para reiniciar el POS

### Ver historial de tickets

Click en **"Ver tickets →"** (esquina superior derecha del POS) para ver los últimos 50 tickets del día con estado de pago.

---

## 5. Servicios

Configuración de los servicios que ofrece el lavadero.

### Crear un servicio nuevo

1. Ir a **Servicios** → **"Nuevo servicio"**
2. Ingresar nombre, descripción y duración estimada
3. Guardar

### Configurar precios por tipo de vehículo

Cada servicio puede tener un precio diferente según el tipo de vehículo (Sedán, SUV, Pickup, etc.). Los precios se configuran en la grilla de la página de servicios.

### Combos

Los combos son paquetes de varios servicios con un precio especial. Se crean desde la página de Servicios.

---

## 6. Agenda de turnos

> Disponible en planes **Pro** y **Enterprise**

### Crear un turno

1. Ir a **Agenda** → **"Nueva cita"**
2. Seleccionar el cliente (o crear uno nuevo)
3. Elegir fecha y hora
4. Seleccionar el tipo de vehículo y los servicios
5. Asignar un empleado (opcional)
6. Agregar notas si es necesario
7. Guardar

### Estados de un turno

| Estado | Descripción |
|---|---|
| Pendiente | Turno agendado, no confirmado |
| Confirmado | El cliente confirmó |
| En proceso | El auto está siendo lavado |
| Listo | Servicio terminado |
| Cancelado | El turno fue cancelado |

---

## 7. Clientes

Base de datos de todos los clientes del lavadero.

### Registrar un cliente

1. Ir a **Clientes** → **"Nuevo cliente"**
2. Completar nombre, teléfono y email
3. Ingresar las patentes de sus vehículos
4. Guardar

### Información por cliente

- Historial de visitas y servicios
- Vehículos registrados
- Puntos de fidelidad acumulados
- Notas internas

---

## 8. Empleados y comisiones

> Disponible en planes **Pro** y **Enterprise**

### Ver empleados

En **Empleados** se ve la lista completa con nombre, rol, sucursal, teléfono y estado (activo/inactivo).

### Configurar comisión de un empleado

1. En la fila del empleado, hacer click en **"Comisión"**
2. Elegir el tipo:
   - **Porcentaje** — % sobre el total del ticket (ej: 10%)
   - **Monto fijo** — Guaraníes por cada ticket atendido (ej: Gs. 5.000)
3. Ingresar el valor
4. Guardar

> Para que la comisión se calcule correctamente, el cajero debe seleccionar el empleado en el POS al cobrar.

### Liquidar comisiones del mes

1. Ir a **Empleados** → **"Liquidar comisiones"**
2. Navegar al mes que querés cerrar con las flechas ← →
3. Ver el resumen: ventas totales, comisión por empleado y total a pagar
4. Para cada empleado, hacer click en **"Liquidar"** → queda en estado Pendiente
5. Cuando se paga, hacer click en **"Marcar pagado"** → queda en verde

---

## 9. Inventario

> Disponible en plan **Enterprise**

### Registrar un producto

1. Ir a **Inventario** → **"Nuevo producto"**
2. Completar nombre, SKU, unidad, stock mínimo y precios
3. Guardar

### Movimientos de stock

Registrar entradas (compras) y salidas (consumo) de productos para mantener el stock actualizado.

### Alertas de stock mínimo

Cuando un producto baja del stock mínimo configurado, aparece una alerta en el inventario.

---

## 10. Reportes

> Disponible en planes **Pro** y **Enterprise**

Panel con métricas del negocio:

- Ingresos por día / semana / mes
- Servicios más realizados
- Métodos de pago más usados
- Tickets por empleado
- Exportación de datos

---

## 11. Contabilidad

> Disponible en planes **Pro** y **Enterprise**

### Proveedores

Registrar los proveedores de insumos del lavadero (nombre, RUC, contacto).

### Órdenes de compra

1. Ir a **Contabilidad** → **Compras** → **"Nueva compra"**
2. Seleccionar el proveedor
3. Agregar los productos comprados con cantidades y precios
4. Guardar

### Estados de una orden de compra

| Estado | Descripción |
|---|---|
| Borrador | En preparación |
| Enviada | Enviada al proveedor |
| Recibida | Mercadería recibida |
| Pagada | Pago realizado |
| Cancelada | Orden cancelada |

### Balance mensual

En el dashboard de Contabilidad se ve un resumen de ingresos vs egresos del mes.

---

## 12. Notificaciones al cliente

> Disponible en planes **Pro** y **Enterprise**

Permite avisar al cliente cuando su auto está listo por WhatsApp, Email o SMS.

### Configurar un canal

1. Ir a **Notificaciones**
2. Para cada canal (WhatsApp / Email / SMS), hacer click en el ícono **▼**
3. Activar con el toggle **"Habilitar"**
4. Completar las credenciales del servicio:
   - **WhatsApp y SMS:** Twilio Account SID + Auth Token + número de origen
   - **Email:** Resend API Key + email de origen
5. Personalizar el **mensaje** con variables:
   - `{nombre}` — Nombre del cliente
   - `{patente}` — Patente del vehículo
   - `{total}` — Monto cobrado
   - `{servicios}` — Lista de servicios realizados
6. Elegir el **modo de envío:**
   - **Automático** — Se envía solo al registrar el cobro en el POS
   - **Manual** — Aparece un botón en el POS para enviar cuando se quiera
7. Hacer click en **"Guardar"**

### Enviar un mensaje de prueba

En la tarjeta de cada canal, ingresar un número o email de prueba y hacer click en **"Probar"**.

### Historial de notificaciones

Al final de la página de Notificaciones se muestra un registro de los últimos mensajes enviados con canal, destinatario, estado y hora.

---

## 13. Equipo — usuarios y roles

Permite que varias personas usen el sistema con distintos permisos.

### Invitar a un usuario

1. Ir a **Equipo** → completar el **email** de la persona
2. Elegir el **rol:**
   - **Admin** — Acceso completo excepto cambiar el plan
   - **Empleado** — Acceso a operaciones del día a día
   - **Cajero** — Solo acceso a la caja POS
3. Hacer click en **"Invitar"**
4. La persona recibe un email con un enlace para aceptar

### Roles y permisos

| Acción | Owner | Admin | Empleado | Cajero |
|---|---|---|---|---|
| Ver dashboard | ✅ | ✅ | ✅ | ✅ |
| Cobrar en POS | ✅ | ✅ | ✅ | ✅ |
| Gestionar servicios | ✅ | ✅ | ✅ | ❌ |
| Ver clientes | ✅ | ✅ | ✅ | ❌ |
| Ver reportes | ✅ | ✅ | ❌ | ❌ |
| Gestionar empleados | ✅ | ✅ | ❌ | ❌ |
| Cambiar plan/pago | ✅ | ❌ | ❌ | ❌ |
| Invitar usuarios | ✅ | ✅ | ❌ | ❌ |

### Cambiar el rol de un usuario

En la lista de miembros, usar el selector de rol en la fila del usuario. Solo owners y admins pueden cambiar roles.

### Desactivar un usuario

Hacer click en el ícono de usuario con X. El usuario pierde acceso pero su historial se conserva.

---

## 14. Mi perfil y plan

Acceder desde el ícono **Mi perfil** en la esquina inferior izquierda del menú.

### Datos personales

- Cambiar el nombre de perfil
- Ver el email y rol asignado
- Cambiar la contraseña

### Plan y facturación (solo Owner)

- Ver el plan actual y fecha de vencimiento
- Días restantes hasta el próximo pago
- Cambiar a un plan diferente
- Historial de pagos con estado (aprobado / pendiente / rechazado)

---

## 15. Sucursales

> Disponible en plan **Enterprise**

Permite gestionar múltiples locales desde un solo panel.

### Agregar una sucursal

1. Ir a **Sucursales** → **"Nueva sucursal"**
2. Completar nombre, dirección y teléfono
3. Guardar

Cada sucursal tiene su propia configuración de empleados, servicios y reportes independientes.

---

## Preguntas frecuentes

**¿Puedo cambiar de plan en cualquier momento?**
Sí. En **Mi perfil → Plan y facturación**, podés cambiar a un plan superior o inferior. El cambio aplica inmediatamente.

**¿Qué pasa si no pago en la fecha de vencimiento?**
Hay un período de gracia de 3 días. Después de ese período la cuenta se suspende automáticamente. Podés reactivarla pagando desde la pantalla de suspensión.

**¿Los datos se pierden si la cuenta se suspende?**
No. Todos los datos se conservan. Al reactivar el plan, todo vuelve a estar disponible.

**¿Puedo usar el sistema desde el celular?**
Sí. El sistema es responsivo y funciona desde cualquier navegador en celular o tablet.

**¿Cómo configuro los tipos de vehículos?**
Al crear la cuenta se generan automáticamente: Sedán, SUV/4x4, Pickup y Camión/Van. Podés editarlos desde la base de datos de Supabase o contactar al administrador.

**¿El sistema funciona sin internet?**
No. CarWash SaaS es una aplicación en la nube y requiere conexión a internet.

---

*Para soporte técnico o consultas, contactar al administrador del sistema.*
