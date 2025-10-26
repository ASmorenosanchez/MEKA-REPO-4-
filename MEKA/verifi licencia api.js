backend-asistencia-carretera (Node.js + Express + MongoDB)

- base para verificacion de licencia por ia 

// FILE: package.json
{
  "name": "backend-asistencia-carretera",
  "version": "1.0.0",
  "description": "APIs para app de asistencia en carretera ,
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


const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const auth = require('../middleware/auth');
const User = require('../models/User');
const { ocrLicense, ocrDocument } = require('../utils/ocr');

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage });

// POST /
// body: form-data -> file: 'licencia', fields: userId
router.post('/licencia', upload.single('licencia'), async (req, res) => {
  try {
    const { userId } = req.body;
    if (!req.file) return res.status(400).json({ msg: 'Archivo no enviado' });
    const result = await ocrLicense(req.file.path);
    // result debería contener numero, nombre, vencimiento
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ msg: 'Usuario no encontrado' });
    user.licencia = { ...result, verificada: true };
    await user.save();
    res.json({ ok: true, result, user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Error en verificación' });
  }
});

module.exports = router;

