# Proyecto: backend-asistencia-carretera (Node.js + Express + MongoDB)

// FILE: package.json
{
  "name": "backend-asistencia-carretera",
  "version": "1.0.0",
  "description": "APIs para app de asistencia en carretera (usuarios, verificación IA, ubicación, fotos)",
  "main": "src/index.js",
  "scripts": {
    "start": "node src/index.js",
    "dev": "nodemon src/index.js"
  },
  "dependencies": {
    "axios": "^1.4.0",
    "bcryptjs": "^2.4.3",
    "express": "^4.18.2",
    "jsonwebtoken": "^9.0.0",
    "mongoose": "^7.4.0",
    "multer": "^1.4.5-lts.1",
    "cors": "^2.8.5",
    "dotenv": "^16.3.1",
    "socket.io": "^4.7.2"
  },
  "devDependencies": {
    "nodemon": "^3.0.1"
  }
}


// FILE: .env.example
MONGO_URI=mongodb://localhost:27017/asistencia
JWT_SECRET=tu_secreto_jwt
PORT=4000
OCR_API_KEY=
CLOUDINARY_URL=


// FILE: src/index.js
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require('http');
const { Server } = require('socket.io');
const connectDB = require('./config/db');

dotenv.config();
connectDB();

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// Rutas
app.use('/api/usuarios', require('./routes/users'));
app.use('/api/verificacion', require('./routes/verify'));
app.use('/api/ubicacion', require('./routes/location'));
app.use('/api/fotos', require('./routes/photos'));

// Socket.io para ubicacion en tiempo real
io.on('connection', (socket) => {
  console.log('Socket conectado:', socket.id);
  socket.on('ubicacion:update', (data) => {
    // data: { tipo: 'moto'|'grua', id, lat, lng }
    io.emit(`ubicacion:${data.tipo}:${data.id}`, data);
  });
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));


// FILE: src/config/db.js
const mongoose = require('mongoose');

module.exports = async function connectDB() {
  try {
    const uri = process.env.MONGO_URI;
    await mongoose.connect(uri);
    console.log('MongoDB conectado');
  } catch (err) {
    console.error('Error conectando a MongoDB:', err.message);
    process.exit(1);
  }
};


// FILE: src/models/User.js
const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  nombre: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  rol: { type: String, enum: ['cliente','conductor','gruero'], default: 'cliente' },
  licencia: {
    numero: String,
    tipo: String,
    vencimiento: Date,
    verificada: { type: Boolean, default: false }
  },
  vehiculo: {
    tipo: String,
    placa: String,
    documentos: {
      soat: Boolean,
      tecnomecanica: Boolean
    },
    verificado: { type: Boolean, default: false }
  },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', UserSchema);

// POST /api/usuarios/registrar
router.post('/registrar', async (req, res) => {
  const { nombre, email, password, rol } = req.body;
  try {
    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ msg: 'Usuario ya existe' });
    user = new User({ nombre, email, password, rol });
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);
    await user.save();

    const payload = { user: { id: user.id } };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// POST /api/usuarios/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ msg: 'Credenciales inválidas' });
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ msg: 'Credenciales inválidas' });
    const payload = { user: { id: user.id } };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// GET /api/usuarios/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ msg: 'Usuario no encontrado' });
    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;



