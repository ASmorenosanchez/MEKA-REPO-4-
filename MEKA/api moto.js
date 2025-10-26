backend-asistencia-carretera (Node.js + Express + MongoDB)


// POST /api/verificacion/grua
router.post('/grua', upload.single('documento'), async (req, res) => {
  try {
    const { userId } = req.body;
    if (!req.file) return res.status(400).json({ msg: 'Archivo no enviado' });
    const result = await ocrDocument(req.file.path);
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ msg: 'Usuario no encontrado' });
    user.vehiculo = user.vehiculo || {};
    user.vehiculo.tipo = 'grua';
    user.vehiculo.placa = result.placa || user.vehiculo.placa;
    user.vehiculo.documentos = { soat: true, tecnomecanica: true };
    user.vehiculo.verificado = true;
    await user.save();
    res.json({ ok: true, result, user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Error en verificación' });
  }
});

// POST /api/verificacion/moto
router.post('/moto', upload.single('documento'), async (req, res) => {
  try {
    const { userId } = req.body;
    if (!req.file) return res.status(400).json({ msg: 'Archivo no enviado' });
    const result = await ocrDocument(req.file.path);
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ msg: 'Usuario no encontrado' });
    user.vehiculo = user.vehiculo || {};
    user.vehiculo.tipo = 'moto';
    user.vehiculo.placa = result.placa || user.vehiculo.placa;
    user.vehiculo.documentos = { soat: true };
    user.vehiculo.verificado = true;
    await user.save();
    res.json({ ok: true, result, user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Error en verificación' });
  }
});

module.exports = router;


// FILE: src/routes/location.js
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');

