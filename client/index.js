const axios = require('axios');

const REGISTRY_URL = process.env.REGISTRY_URL || 'http://localhost:3000';
const SERVICE_NAME = 'hello-service';
const CALLS = parseInt(process.env.CALLS || '6');

async function discover(name) {
  const { data } = await axios.get(`${REGISTRY_URL}/discover/${name}`);
  if (!data.length) throw new Error(`No instances found for "${name}"`);
  return data;
}

function pickRandom(instances) {
  return instances[Math.floor(Math.random() * instances.length)];
}

async function callService(instance) {
  const url = `http://${instance.host}:${instance.port}/hello`;
  const { data } = await axios.get(url);
  return data;
}

async function run() {
  console.log(`Discovering "${SERVICE_NAME}" from registry at ${REGISTRY_URL}\n`);

  const instances = await discover(SERVICE_NAME);
  console.log(`Found ${instances.length} instance(s):`, instances.map(i => i.id));
  console.log(`\nMaking ${CALLS} calls (random instance each time):\n`);

  for (let i = 1; i <= CALLS; i++) {
    const instance = pickRandom(instances);
    try {
      const result = await callService(instance);
      console.log(`Call ${i} → ${result.instance}: "${result.message}"`);
    } catch (err) {
      console.error(`Call ${i} → ${instance.id} FAILED: ${err.message}`);
    }
  }
}

run().catch(err => {
  console.error('Client error:', err.message);
  process.exit(1);
});
