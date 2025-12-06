const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const speakeasy = require('speakeasy');
const qrcode = require('qrcode');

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
const USERS_FILE = path.join(__dirname, 'users.json');
const JWT_SECRET = process.env.JWT_SECRET || 'tasksync-secret-key-2024';
const SALT_ROUNDS = 10;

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

// Función para leer usuarios del archivo
function readUsers() {
  try {
    const data = fs.readFileSync(USERS_FILE, 'utf8');
    return JSON.parse(data).users;
  } catch (error) {
    console.error('Error leyendo archivo de usuarios:', error);
    return [];
  }
}

// Función para guardar usuarios en el archivo
function saveUsers(users) {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify({ users }, null, 2));
    return true;
  } catch (error) {
    console.error('Error guardando usuarios:', error);
    return false;
  }
}

// Middleware de autenticación JWT
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ message: 'Token no proporcionado' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Token inválido o expirado' });
    }
    req.user = user;
    next();
  });
}

// Socket.IO - Manejo de conexiones con autenticación JWT
io.use((socket, next) => {
  const token = socket.handshake.auth.token;

  if (!token) {
    return next(new Error('Token no proporcionado'));
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return next(new Error('Token inválido'));
    }
    socket.user = user;
    next();
  });
});

io.on('connection', (socket) => {
  console.log('Nuevo cliente conectado:', socket.id, 'Usuario:', socket.user.username);

  socket.on('disconnect', () => {
    console.log('Cliente desconectado:', socket.id);
  });
});

// ===== RUTAS DE AUTENTICACIÓN =====

// POST /register - Registrar nuevo usuario
app.post('/register', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: 'Username y password son requeridos' });
    }

    const users = readUsers();

    // Verificar si el usuario ya existe
    if (users.find(u => u.username === username)) {
      return res.status(409).json({ message: 'El usuario ya existe' });
    }

    // Encriptar la contraseña
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    // Crear nuevo usuario
    const newUser = {
      id: users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1,
      username,
      password: hashedPassword,
      mfaSecret: null,
      mfaEnabled: false,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    saveUsers(users);

    res.status(201).json({ 
      message: 'Usuario registrado exitosamente',
      userId: newUser.id,
      username: newUser.username
    });
  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({ message: 'Error al registrar usuario' });
  }
});

// POST /login - Iniciar sesión (paso 1: validar credenciales)
app.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: 'Username y password son requeridos' });
    }

    const users = readUsers();
    const user = users.find(u => u.username === username);

    if (!user) {
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    // Verificar contraseña
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    // Si el usuario tiene MFA habilitado, requerir código TOTP
    if (user.mfaEnabled) {
      return res.json({ 
        requiresMFA: true,
        userId: user.id,
        message: 'Ingresa el código de autenticación'
      });
    }

    // Si no tiene MFA, generar token directamente
    const token = jwt.sign(
      { id: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        mfaEnabled: user.mfaEnabled
      }
    });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ message: 'Error al iniciar sesión' });
  }
});

// POST /verify-mfa - Verificar código TOTP y generar token
app.post('/verify-mfa', async (req, res) => {
  try {
    const { userId, token } = req.body;

    if (!userId || !token) {
      return res.status(400).json({ message: 'UserId y token son requeridos' });
    }

    const users = readUsers();
    const user = users.find(u => u.id === parseInt(userId));

    if (!user || !user.mfaEnabled || !user.mfaSecret) {
      return res.status(400).json({ message: 'Usuario no encontrado o MFA no habilitado' });
    }

    // Verificar código TOTP
    const verified = speakeasy.totp.verify({
      secret: user.mfaSecret,
      encoding: 'base32',
      token,
      window: 2
    });

    if (!verified) {
      return res.status(401).json({ message: 'Código MFA inválido' });
    }

    // Generar JWT
    const jwtToken = jwt.sign(
      { id: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token: jwtToken,
      user: {
        id: user.id,
        username: user.username,
        mfaEnabled: user.mfaEnabled
      }
    });
  } catch (error) {
    console.error('Error verificando MFA:', error);
    res.status(500).json({ message: 'Error al verificar MFA' });
  }
});

// GET /generate-mfa - Generar secreto MFA y código QR
app.get('/generate-mfa', authenticateToken, async (req, res) => {
  try {
    const users = readUsers();
    const user = users.find(u => u.id === req.user.id);

    if (!user) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    // Generar secreto MFA
    const secret = speakeasy.generateSecret({
      name: `TaskSync (${user.username})`
    });

    // Generar código QR
    const qrImage = await qrcode.toDataURL(secret.otpauth_url);

    // Guardar secreto (aún no habilitado hasta que se verifique)
    user.mfaSecret = secret.base32;
    user.mfaEnabled = false;
    saveUsers(users);

    res.json({
      secret: secret.base32,
      qrCode: qrImage
    });
  } catch (error) {
    console.error('Error generando MFA:', error);
    res.status(500).json({ message: 'Error al generar MFA' });
  }
});

// POST /enable-mfa - Habilitar MFA después de verificar código
app.post('/enable-mfa', authenticateToken, async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ message: 'Token es requerido' });
    }

    const users = readUsers();
    const user = users.find(u => u.id === req.user.id);

    if (!user || !user.mfaSecret) {
      return res.status(400).json({ message: 'Genera primero el código QR' });
    }

    // Verificar código TOTP
    const verified = speakeasy.totp.verify({
      secret: user.mfaSecret,
      encoding: 'base32',
      token,
      window: 2
    });

    if (!verified) {
      return res.status(401).json({ message: 'Código MFA inválido' });
    }

    // Habilitar MFA
    user.mfaEnabled = true;
    saveUsers(users);

    res.json({ 
      message: 'MFA habilitado exitosamente',
      mfaEnabled: true
    });
  } catch (error) {
    console.error('Error habilitando MFA:', error);
    res.status(500).json({ message: 'Error al habilitar MFA' });
  }
});

// ===== RUTAS REST API =====

// GET /tasks - Listar todas las tareas
app.get('/tasks', authenticateToken, (req, res) => {
  const tasks = readTasks();
  res.json(tasks);
});

// GET /tasks/:id - Obtener una tarea específica
app.get('/tasks/:id', authenticateToken, (req, res) => {
  const tasks = readTasks();
  const task = tasks.find(t => t.id === parseInt(req.params.id));
  
  if (!task) {
    return res.status(404).json({ message: 'Tarea no encontrada' });
  }
  
  res.json(task);
});

// POST /tasks - Agregar una nueva tarea
app.post('/tasks', authenticateToken, (req, res) => {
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
app.put('/tasks/:id', authenticateToken, (req, res) => {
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
app.delete('/tasks/:id', authenticateToken, (req, res) => {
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
