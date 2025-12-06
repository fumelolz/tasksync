# TaskSync - Aplicación de Gestión de Tareas en Tiempo Real

![TaskSync Banner](https://img.shields.io/badge/Angular-v20-red?logo=angular) ![Node.js](https://img.shields.io/badge/Node.js-v18+-green?logo=node.js) ![Socket.IO](https://img.shields.io/badge/Socket.IO-v4.6-blue?logo=socket.io)

TaskSync es una aplicación web colaborativa de gestión de tareas que combina **peticiones asíncronas con Axios** y **comunicación en tiempo real con Socket.IO**, permitiendo a múltiples usuarios trabajar simultáneamente y ver los cambios instantáneamente.

## Tabla de Contenidos
- [Características](#características)
- [Tecnologías Utilizadas](#tecnologías-utilizadas)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [Instalación y Configuración](#instalación-y-configuración)
- [Ejecución del Proyecto](#ejecución-del-proyecto)
- [Descripción Técnica](#descripción-técnica)
- [API Endpoints](#api-endpoints)
- [Capturas de Pantalla](#capturas-de-pantalla)

## Características

- **CRUD Completo**: Crear, leer, actualizar y eliminar tareas
- **Sincronización en Tiempo Real**: Los cambios se reflejan instantáneamente en todos los clientes conectados
- **Notificaciones Automáticas**: Socket.IO emite eventos cuando se agregan, modifican o eliminan tareas
- **Autenticación de Usuarios**: Sistema de registro y login con validación de credenciales
- **Autenticación de Dos Factores (MFA)**: Seguridad adicional mediante códigos TOTP generados por apps como Google Authenticator
- **Persistencia de Datos**: Las tareas y usuarios se almacenan en archivos JSON
- **Interfaz Moderna**: Diseño limpio y responsive con Angular
- **Comunicación Asíncrona**: Uso de Axios para peticiones HTTP eficientes

## Tecnologías Utilizadas

### Backend
- **Node.js** - Entorno de ejecución
- **Express** - Framework web
- **Socket.IO** - Comunicación en tiempo real
- **speakeasy** - Generación y validación de códigos TOTP para MFA
- **qrcode** - Generación de códigos QR para configuración MFA
- **CORS** - Manejo de permisos cross-origin
- **File System (fs)** - Persistencia de datos

### Frontend
- **Angular 19** - Framework frontend
- **TypeScript** - Lenguaje de programación
- **Axios** - Cliente HTTP para peticiones REST
- **Socket.IO Client** - Cliente para conexiones WebSocket
- **RxJS** - Programación reactiva

## Estructura del Proyecto

```
tasksync/
├── server/                     # Backend Node.js
│   ├── server.js               # Servidor Express + Socket.IO
│   ├── data.json               # Base de datos de tareas
│   ├── users.json              # Base de datos de usuarios
│   └── package.json            # Dependencias del backend
│
└── tasksync-frontend/          # Frontend Angular
    ├── src/
    │   └── app/
    │       ├── models/
    │       │   └── task.model.ts       # Interfaz Task
    │       ├── services/
    │       │   ├── task.service.ts     # Servicio Axios (CRUD)
    │       │   ├── socket.service.ts   # Servicio Socket.IO
    │       │   └── auth.service.ts     # Servicio de autenticación
    │       ├── guards/
    │       │   └── auth.guard.ts       # Protección de rutas
    │       ├── components/
    │       │   ├── login/              # Componente de login
    │       │   ├── register/           # Componente de registro
    │       │   ├── mfa-setup/          # Configuración MFA
    │       │   ├── task-list/          # Componente lista de tareas
    │       │   └── task-form/          # Componente formulario
    │       └── app.component.ts
    └── package.json
```

## Instalación y Configuración

### Prerrequisitos
- **Node.js** v18 o superior
- **npm** v9 o superior
- **Angular CLI** v19 o superior

### 1. Clonar o descargar el proyecto

```bash
cd tasksync
```

### 2. Instalar dependencias del backend

```bash
cd server
npm install
```

**Dependencias instaladas:**
- express
- socket.io
- cors
- axios
- speakeasy
- qrcode

### 3. Instalar dependencias del frontend

```bash
cd ../tasksync-frontend
npm install
```

**Dependencias adicionales instaladas:**
- axios
- socket.io-client

## Ejecución del Proyecto

### Backend (Puerto 3000)

```bash
cd server
npm start
```

El servidor estará corriendo en: `http://localhost:3000`

### Frontend (Puerto 4200)

En otra terminal:

```bash
cd tasksync-frontend
ng serve
```

La aplicación estará disponible en: `http://localhost:4200`

## Descripción Técnica

### Integración de Axios

**TaskService** (`task.service.ts`) utiliza Axios para realizar todas las operaciones CRUD mediante peticiones HTTP asíncronas:

```typescript
// Ejemplo: Crear una tarea
async createTask(task: Partial<Task>): Promise<Task> {
  const response = await this.api.post<Task>('/tasks', task);
  return response.data;
}
```

**Ventajas de Axios:**
- Sintaxis simple y limpia con async/await
- Interceptors para manejo de errores global
- Transformación automática de JSON
- Soporte de TypeScript

### Integración de Socket.IO

**SocketService** (`socket.service.ts`) gestiona la conexión WebSocket y escucha eventos en tiempo real:

```typescript
onTaskAdded(): Observable<Task> {
  return new Observable(observer => {
    this.socket.on('taskAdded', (task: Task) => {
      observer.next(task);
    });
  });
}
```

**Eventos Socket.IO emitidos por el servidor:**

| Evento | Descripción | Datos enviados |
|--------|-------------|----------------|
| `taskAdded` | Nueva tarea creada | Objeto Task completo |
| `taskUpdated` | Tarea modificada | Objeto Task actualizado |
| `taskDeleted` | Tarea eliminada | ID de la tarea |

**Flujo de comunicación:**

1. **Usuario A** crea una tarea usando el formulario
2. **TaskService** envía petición POST con Axios → `/tasks`
3. **Servidor Express** guarda la tarea y emite `taskAdded` vía Socket.IO
4. **Usuario B** recibe el evento en tiempo real vía **SocketService**
5. La interfaz se actualiza automáticamente sin recargar la página

### Arquitectura de Componentes

**TaskListComponent:**
- Muestra la lista de tareas
- Se suscribe a eventos Socket.IO para actualizaciones en tiempo real
- Gestiona acciones: editar, eliminar, marcar como completada

**TaskFormComponent:**
- Formulario para crear/editar tareas
- Validaciones en tiempo real
- Manejo de estados (cargando, error)

## API Endpoints

### Autenticación

#### POST `/auth/register`
Registra un nuevo usuario

**Body:**
```json
{
  "username": "usuario123",
  "password": "contraseña123"
}
```

#### POST `/auth/login`
Inicia sesión

**Body:**
```json
{
  "username": "usuario123",
  "password": "contraseña123"
}
```

**Respuesta (sin MFA):**
```json
{
  "token": "jwt-token-here",
  "user": {
    "id": 1,
    "username": "usuario123",
    "mfaEnabled": false
  }
}
```

**Respuesta (con MFA):**
```json
{
  "requiresMFA": true,
  "tempToken": "temporary-token"
}
```

#### POST `/auth/verify-mfa`
Verifica código MFA

**Body:**
```json
{
  "tempToken": "temporary-token",
  "token": "123456"
}
```

#### POST `/auth/mfa/setup`
Genera secreto y QR para configurar MFA

**Headers:**
```
Authorization: Bearer jwt-token
```

**Respuesta:**
```json
{
  "secret": "base32-secret",
  "qrCode": "data:image/png;base64,..."
}
```

#### POST `/auth/mfa/verify`
Activa MFA después de verificar código

**Headers:**
```
Authorization: Bearer jwt-token
```

**Body:**
```json
{
  "token": "123456"
}
```

### Tareas

#### GET `/tasks`
Obtiene todas las tareas

**Respuesta:**
```json
[
  {
    "id": 1,
    "title": "Completar proyecto",
    "description": "Finalizar TaskSync",
    "completed": false,
    "createdAt": "2025-01-15T10:00:00.000Z"
  }
]
```

### POST `/tasks`
Crea una nueva tarea

**Body:**
```json
{
  "title": "Nueva tarea",
  "description": "Descripción opcional"
}
```

### PUT `/tasks/:id`
Actualiza una tarea existente

**Body:**
```json
{
  "title": "Tarea actualizada",
  "completed": true
}
```

### DELETE `/tasks/:id`
Elimina una tarea

**Respuesta:**
```json
{
  "message": "Tarea eliminada correctamente"
}
```

## Capturas de Pantalla

### Interfaz Principal
![Dashboard](./images/principal.png)
*Vista principal con lista de tareas y formulario*

### Sincronización en Tiempo Real
![Real-time Sync](./images/conectados.png)
*Demostración de sincronización instantánea entre usuarios*

### Indicador de Conexión
![Connection Status](./images/online.png)
*Indicador verde muestra conexión activa con Socket.IO*

## Video Demostrativo

Para ver la aplicación en funcionamiento con dos usuarios conectados simultáneamente, consulta el video [incluido en la entrega del proyecto.](https://www.youtube.com/watch?v=qSH2CFlidno)

## Colaboración en Tiempo Real

La aplicación permite que múltiples usuarios autenticados trabajen simultáneamente:

1. Registra usuarios en **dos navegadores diferentes** (o pestañas en modo incógnito)
2. Inicia sesión en ambos navegadores
3. Crea una tarea en el **navegador A**
4. Observa cómo aparece instantáneamente en el **navegador B**
5. Edita o elimina desde cualquier navegador
6. Los cambios se sincronizan automáticamente

## Seguridad con MFA

Para habilitar la autenticación de dos factores:

1. Inicia sesión en tu cuenta
2. Ve a "Configurar MFA" en el menú
3. Escanea el código QR con Google Authenticator, Authy o similar
4. Ingresa el código de 6 dígitos para activar MFA
5. En futuros inicios de sesión, se solicitará el código además de la contraseña

## Notas Importantes

- El servidor debe estar corriendo antes de iniciar el frontend
- Por defecto, el backend usa el puerto **3000** y el frontend el **4200**
- Las tareas se guardan en `server/data.json`
- Los usuarios se guardan en `server/users.json`
- La conexión Socket.IO se indica con un punto verde/rojo en la interfaz
- Para usar MFA necesitas una app autenticadora compatible con TOTP (Google Authenticator, Authy, etc.)
