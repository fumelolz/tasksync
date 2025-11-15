# TaskSync Server

Backend para la aplicación TaskSync - Servidor Express con Socket.IO para gestión de tareas en tiempo real.

## Instalación

```bash
npm install
```

## Ejecución

```bash
npm start
```

El servidor se ejecutará en `http://localhost:3000`

## Dependencias

- **express**: Framework web para Node.js
- **socket.io**: Biblioteca para comunicación en tiempo real
- **cors**: Middleware para habilitar CORS
- **axios**: Cliente HTTP

## Estructura

- `server.js`: Servidor principal con endpoints REST y Socket.IO
- `data.json`: Archivo de persistencia para tareas

## Endpoints

### REST API

- `GET /tasks` - Obtener todas las tareas
- `GET /tasks/:id` - Obtener una tarea específica
- `POST /tasks` - Crear nueva tarea
- `PUT /tasks/:id` - Actualizar tarea
- `DELETE /tasks/:id` - Eliminar tarea

### Socket.IO Events

**Emitidos por el servidor:**
- `taskAdded` - Cuando se crea una nueva tarea
- `taskUpdated` - Cuando se actualiza una tarea
- `taskDeleted` - Cuando se elimina una tarea
