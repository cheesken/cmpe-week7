const express = require('express');
const app = express();
app.use(express.json());

const services = {}; // { name: [{ host, port, id }] }

// Register a service instance
app.post('/register', (req, res) => {
  const { name, host, port } = req.body;
  if (!name || !host || !port) return res.status(400).json({ error: 'name, host, port required' });

  const id = `${host}:${port}`;
  if (!services[name]) services[name] = [];

  const exists = services[name].find(s => s.id === id);
  if (!exists) {
    services[name].push({ id, host, port });
    console.log(`[+] Registered ${name} @ ${id}`);
  }

  res.json({ ok: true, id });
});

// Deregister a service instance
app.delete('/register/:name/:id', (req, res) => {
  const { name, id } = req.params;
  if (services[name]) {
    services[name] = services[name].filter(s => s.id !== decodeURIComponent(id));
    console.log(`[-] Deregistered ${name} @ ${id}`);
  }
  res.json({ ok: true });
});

// Discover all instances of a service
app.get('/discover/:name', (req, res) => {
  const instances = services[req.params.name] || [];
  res.json(instances);
});

// List all registered services
app.get('/services', (req, res) => res.json(services));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Registry running on port ${PORT}`));
