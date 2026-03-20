# Microservice with Service Discovery

A demonstration of **client-side service discovery** using a custom service registry. Two instances of the same microservice register themselves on startup, and a client discovers and load-balances across them at runtime.

---

## Architecture

```
┌─────────────┐        POST /register        ┌──────────────────┐
│  service-a  │ ───────────────────────────► │                  │
│  :3001      │                              │  Service Registry│
└─────────────┘                              │  :3000           │
                                             │                  │
┌─────────────┐        POST /register        │  Tracks all      │
│  service-b  │ ───────────────────────────► │  live instances  │
│  :3001      │                              └──────────────────┘
└─────────────┘                                      ▲
                                                     │ GET /discover/hello-service
                                                     │
                                              ┌──────┴──────┐
                                              │   Client    │
                                              │             │
                                              │ picks random│
                                              │ instance &  │
                                              │ calls it    │
                                              └─────────────┘
```

**Flow:**
1. `service-a` and `service-b` start up and POST their host/port to the registry
2. The client asks the registry: *"who is running hello-service?"*
3. Registry returns a list of live instances
4. Client picks one at random and calls it directly
5. Repeat — each call may hit a different instance

---

## Project Structure

```
week7/
├── registry/           # Service registry
│   ├── index.js        # Express server — tracks registered instances
│   ├── package.json
│   └── Dockerfile
├── service/            # The microservice (same image, 2 instances)
│   ├── index.js        # Registers itself on startup, exposes /hello
│   ├── package.json
│   └── Dockerfile
├── client/             # Discovery client
│   ├── index.js        # Discovers instances, picks random, calls it
│   ├── package.json
│   └── Dockerfile
└── docker-compose.yml  # Wires everything together
```

---

## How It Works

### Service Registry (`registry/`)

A lightweight Express server that maintains an in-memory list of service instances.

| Endpoint | Method | Description |
|---|---|---|
| `/register` | POST | Register a new service instance |
| `/register/:name/:id` | DELETE | Deregister an instance (on shutdown) |
| `/discover/:name` | GET | Get all instances of a service |
| `/services` | GET | List all registered services |

### Microservice (`service/`)

A simple Express server exposing:
- `GET /hello` — returns a greeting with the instance ID
- `GET /health` — health check

On startup, it **self-registers** with the registry by posting its `host` and `port`. On shutdown (`SIGTERM`/`SIGINT`), it deregisters itself cleanly.

### Discovery Client (`client/`)

1. Calls `GET /discover/hello-service` on the registry
2. Receives the list of live instances
3. Picks one at **random** on each call
4. Calls `GET /hello` directly on that instance

No hardcoded addresses — the client only knows the registry URL.

---

## Tech Stack

- **Runtime:** Node.js 20
- **Framework:** Express
- **HTTP client:** Axios
- **Containerization:** Docker + Docker Compose

---

## Running the Project

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running

### Start everything

```bash
docker-compose up --build
```

This will:
1. Build images for registry, service, and client
2. Start the registry on port `3000`
3. Start `service-a` on port `3001` and `service-b` on port `3002`
4. Both services self-register with the registry
5. The client discovers both instances and makes 8 random calls

### Expected output

```
registry-1   | [+] Registered hello-service @ service-a:3001
registry-1   | [+] Registered hello-service @ service-b:3001
service-a-1  | Registered as service-a:3001
service-b-1  | Registered as service-b:3001

client-1     | Found 2 instance(s): [ 'service-a:3001', 'service-b:3001' ]
client-1     | Making 8 calls (random instance each time):

client-1     | Call 1 → service-a:3001: "Hello from instance service-a:3001"
client-1     | Call 2 → service-b:3001: "Hello from instance service-b:3001"
client-1     | Call 3 → service-b:3001: "Hello from instance service-b:3001"
...
```

### Stop everything

```bash
docker-compose down
```

---

## Service Discovery — Why It Matters

Traditional approaches hardcode service addresses:

```js
// Bad — breaks if the address changes
fetch("http://localhost:3001/hello")
```

With service discovery, the client looks up addresses at runtime:

```js
// Good — works regardless of where the service is running
const instances = await registry.discover("hello-service")
const instance = pickRandom(instances)
fetch(`http://${instance.host}:${instance.port}/hello`)
```

This enables:
- **Horizontal scaling** — add more instances without changing client config
- **Fault tolerance** — dead instances can be removed from the registry
- **Dynamic infrastructure** — services can move between hosts/ports freely

---

## Deliverables

- [x] GitHub repo
- [x] Architecture diagram (see above)
- [x] Demo video
