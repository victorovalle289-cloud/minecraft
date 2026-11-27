const express = require('express');
const path = require('path');
const fs = require('fs');

// Cargar variables de entorno de .env si existe el archivo
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  envContent.split('\n').forEach((line) => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const [key, ...values] = trimmed.split('=');
      if (key && values.length > 0) {
        process.env[key.trim()] = values.join('=').trim();
      }
    }
  });
}

const app = express();
const PORT = process.env.PORT || 3000;

// Servir la carpeta node_modules para Three.js y dependencias locales
app.use('/node_modules', express.static(path.join(__dirname, 'node_modules')));

// Servir archivos estáticos del juego desde la carpeta 'public'
app.use(express.static(path.join(__dirname, 'public')));

// Ruta de fallback para servir index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Inicio del servidor
app.listen(PORT, () => {
  console.log('====================================================');
  console.log(`🎮 Servidor Minecraft Iniciado`);
  console.log(`🚀 URL local: http://localhost:${PORT}`);
  console.log(`📁 Directorio estático: ${path.join(__dirname, 'public')}`);
  console.log('====================================================');
});
