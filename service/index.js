const express = require('express');
const axios = require('axios');
const app = express();

const SERVICE_NAME = 'hello-service';
const HOST = process.env.HOST || 'localhost';
const PORT = process.env.PORT || 3001;
const REGISTRY_URL = process.env.REGISTRY_URL || 'http://localhost:3000';
const INSTANCE_ID = `${HOST}:${PORT}`;

// Register with registry on startup
async function register() {
  try {
    await axios.post(`${REGISTRY_URL}/register`, {
      name: SERVICE_NAME,
      host: HOST,
      port: Number(PORT),
    });
    console.log(`Registered as ${INSTANCE_ID}`);
  } catch (err) {
    console.error('Failed to register:', err.message);
    setTimeout(register, 3000); // retry
  }
}

// Deregister on shutdown
async function deregister() {
  try {
    await axios.delete(`${REGISTRY_URL}/register/${SERVICE_NAME}/${encodeURIComponent(INSTANCE_ID)}`);
    console.log('Deregistered');
  } catch (_) {}
}

app.get('/hello', (req, res) => {
  res.json({
    message: `Hello from instance ${INSTANCE_ID}`,
    instance: INSTANCE_ID,
    timestamp: new Date().toISOString(),
  });
});

app.get('/health', (req, res) => res.json({ status: 'ok', instance: INSTANCE_ID }));

app.listen(PORT, async () => {
  console.log(`Service running on port ${PORT}`);
  await register();
});

process.on('SIGTERM', async () => { await deregister(); process.exit(0); });
process.on('SIGINT',  async () => { await deregister(); process.exit(0); });
