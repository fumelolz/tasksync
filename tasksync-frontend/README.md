# TaskSync Frontend

Frontend de la aplicación TaskSync - Aplicación Angular con Axios y Socket.IO client para gestión de tareas en tiempo real.

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 20.3.3.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Karma](https://karma-runner.github.io) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Estructura del Proyecto

```
src/
├── app/
│   ├── models/
│   │   └── task.model.ts           # Interface de Task
│   ├── services/
│   │   ├── task.service.ts         # Servicio con Axios para CRUD
│   │   └── socket.service.ts       # Servicio Socket.IO
│   ├── components/
│   │   ├── task-list/              # Lista de tareas
│   │   └── task-form/              # Formulario de tareas
│   └── app.component.ts
```

## Tecnologías

- **Angular 19**: Framework principal
- **Axios**: Cliente HTTP para peticiones REST
- **Socket.IO Client**: Cliente WebSocket para tiempo real
- **TypeScript**: Lenguaje de programación
- **RxJS**: Programación reactiva

## Servicios

### TaskService
Maneja todas las operaciones CRUD usando Axios:
- `getTasks()` - Obtener todas las tareas
- `createTask()` - Crear nueva tarea
- `updateTask()` - Actualizar tarea
- `deleteTask()` - Eliminar tarea

### SocketService
Gestiona la conexión WebSocket y eventos en tiempo real:
- `onTaskAdded()` - Observable para nuevas tareas
- `onTaskUpdated()` - Observable para tareas actualizadas
- `onTaskDeleted()` - Observable para tareas eliminadas

## Componentes

### TaskListComponent
- Muestra la lista de tareas
- Se actualiza automáticamente con Socket.IO
- Permite marcar como completado, editar y eliminar

### TaskFormComponent
- Formulario para crear/editar tareas
- Validación de campos
- Manejo de estados de carga y error

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
