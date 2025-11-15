const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:4200",
    methods: ["GET", "POST", "PUT", "DELETE"]
  }
});

const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

// Middleware
app.use(cors());
app.use(express.json());

// Función para leer tareas del archivo
function readTasks() {
  try {
    const data = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(data).tasks;
  } catch (error) {
    console.error('Error leyendo archivo de tareas:', error);
    return [];
  }
}

// Función para guardar tareas en el archivo
function saveTasks(tasks) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify({ tasks }, null, 2));
    return true;
  } catch (error) {
    console.error('Error guardando tareas:', error);
    return false;
  }
}

// Socket.IO - Manejo de conexiones
io.on('connection', (socket) => {
  console.log('Nuevo cliente conectado:', socket.id);

  socket.on('disconnect', () => {
    console.log('Cliente desconectado:', socket.id);
  });
});

// ===== RUTAS REST API =====

// GET /tasks - Listar todas las tareas
app.get('/tasks', (req, res) => {
  const tasks = readTasks();
  res.json(tasks);
});

// GET /tasks/:id - Obtener una tarea específica
app.get('/tasks/:id', (req, res) => {
  const tasks = readTasks();
  const task = tasks.find(t => t.id === parseInt(req.params.id));
  
  if (!task) {
    return res.status(404).json({ message: 'Tarea no encontrada' });
  }
  
  res.json(task);
});

// POST /tasks - Agregar una nueva tarea
app.post('/tasks', (req, res) => {
  const tasks = readTasks();
  const { title, description } = req.body;

  if (!title) {
    return res.status(400).json({ message: 'El título es requerido' });
  }

  const newTask = {
    id: tasks.length > 0 ? Math.max(...tasks.map(t => t.id)) + 1 : 1,
    title,
    description: description || '',
    completed: false,
    createdAt: new Date().toISOString()
  };

  tasks.push(newTask);
  
  if (saveTasks(tasks)) {
    // Emitir evento Socket.IO a todos los clientes conectados
    io.emit('taskAdded', newTask);
    res.status(201).json(newTask);
  } else {
    res.status(500).json({ message: 'Error al guardar la tarea' });
  }
});

// PUT /tasks/:id - Editar una tarea existente
app.put('/tasks/:id', (req, res) => {
  const tasks = readTasks();
  const taskIndex = tasks.findIndex(t => t.id === parseInt(req.params.id));

  if (taskIndex === -1) {
    return res.status(404).json({ message: 'Tarea no encontrada' });
  }

  const { title, description, completed } = req.body;
  
  // Actualizar solo los campos proporcionados
  if (title !== undefined) tasks[taskIndex].title = title;
  if (description !== undefined) tasks[taskIndex].description = description;
  if (completed !== undefined) tasks[taskIndex].completed = completed;
  
  tasks[taskIndex].updatedAt = new Date().toISOString();

  if (saveTasks(tasks)) {
    // Emitir evento Socket.IO a todos los clientes conectados
    io.emit('taskUpdated', tasks[taskIndex]);
    res.json(tasks[taskIndex]);
  } else {
    res.status(500).json({ message: 'Error al actualizar la tarea' });
  }
});

// DELETE /tasks/:id - Eliminar una tarea
app.delete('/tasks/:id', (req, res) => {
  const tasks = readTasks();
  const taskIndex = tasks.findIndex(t => t.id === parseInt(req.params.id));

  if (taskIndex === -1) {
    return res.status(404).json({ message: 'Tarea no encontrada' });
  }

  const deletedTask = tasks[taskIndex];
  tasks.splice(taskIndex, 1);

  if (saveTasks(tasks)) {
    // Emitir evento Socket.IO a todos los clientes conectados
    io.emit('taskDeleted', deletedTask.id);
    res.json({ message: 'Tarea eliminada correctamente', task: deletedTask });
  } else {
    res.status(500).json({ message: 'Error al eliminar la tarea' });
  }
});

// Ruta raíz
app.get('/', (req, res) => {
  res.json({ 
    message: 'TaskSync API Server',
    version: '1.0.0',
    endpoints: {
      tasks: '/tasks',
      addTask: 'POST /tasks',
      updateTask: 'PUT /tasks/:id',
      deleteTask: 'DELETE /tasks/:id'
    }
  });
});

// Iniciar servidor
server.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
