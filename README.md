# ⚡ Skill Intelligence Engine

> AI-powered Skill Graph & Recommendation Microservice — local-first, zero-cost, production-ready.

[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=nodedotjs)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript)](https://www.typescriptlang.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

---

## 🎯 What It Does

Provide a skill like **"React.js"**, **"Python"**, or **"Docker"** — get back:

- ✅ Related skills with confidence scores
- ✅ Semantic similarity results via vector search
- ✅ Knowledge graph relationships (parent/child/ecosystem)
- ✅ Logos, categories, aliases
- ✅ Smart ranking (vector × 0.5 + graph × 0.3 + fuzzy × 0.2)

**No paid APIs. No cloud dependencies. 100% local-first.**

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────┐
│                  REST API Layer                  │
│     Express.js + Helmet + CORS + Rate Limit      │
├─────────────────────────────────────────────────┤
│                 Service Layer                    │
│   ┌──────────┐ ┌──────────┐ ┌──────────────┐    │
│   │ Vector   │ │Knowledge │ │   Fuzzy      │    │
│   │ Search   │ │  Graph   │ │   Search     │    │
│   │(LanceDB) │ │          │ │  (Fuse.js)   │    │
│   └──────────┘ └──────────┘ └──────────────┘    │
├─────────────────────────────────────────────────┤
│              Embedding Layer                     │
│        @xenova/transformers (MiniLM-L6)          │
├─────────────────────────────────────────────────┤
│              Data Layer                          │
│    skills.json → LanceDB (local vector DB)       │
└─────────────────────────────────────────────────┘
```

---

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Build Embeddings (one-time)

```bash
npm run build:embeddings
```

This downloads the AI model (~30MB) and generates vector embeddings for all skills.

### 3. Start the Server

```bash
npm run dev
```

Server starts at `http://localhost:3500`

---

## 📡 API Reference

### `GET /health`

```bash
curl http://localhost:3500/health
```

```json
{
  "status": "healthy",
  "uptime": 42.5,
  "vectorDbReady": true,
  "embeddingModelReady": true,
  "skillCount": 50,
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

### `GET /api/v1/skills`

List all skills in the dataset.

```bash
curl http://localhost:3500/api/v1/skills
```

### `GET /api/v1/skills/:name`

Get a specific skill by name or alias.

```bash
curl http://localhost:3500/api/v1/skills/react
```

### `POST /api/v1/related-skills`

Find related skills using smart ranking (vector + graph + fuzzy).

```bash
curl -X POST http://localhost:3500/api/v1/related-skills \
  -H "Content-Type: application/json" \
  -d '{"skill": "React.js", "limit": 5}'
```

```json
{
  "skill": "React.js",
  "category": "frontend",
  "logo": "https://cdn.simpleicons.org/react",
  "aliases": ["react", "reactjs", "react.js"],
  "description": "Declarative, component-based JavaScript library...",
  "relatedSkills": [
    {
      "name": "JavaScript",
      "score": 0.95,
      "category": "language",
      "logo": "https://cdn.simpleicons.org/javascript",
      "matchType": "combined"
    },
    {
      "name": "Next.js",
      "score": 0.91,
      "category": "frontend",
      "logo": "https://cdn.simpleicons.org/nextdotjs",
      "matchType": "combined"
    }
  ],
  "ecosystem": "JavaScript",
  "trending": true,
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

### `POST /api/v1/semantic-search`

Search by natural language query using vector similarity.

```bash
curl -X POST http://localhost:3500/api/v1/semantic-search \
  -H "Content-Type: application/json" \
  -d '{"query": "frontend framework", "limit": 5}'
```

### `POST /api/v1/rebuild-embeddings`

Rebuild the vector index (admin operation).

```bash
curl -X POST http://localhost:3500/api/v1/rebuild-embeddings
```

---

## 📂 Project Structure

```
src/
├── config/           → Environment configuration
├── controllers/      → Request handlers
├── routes/           → Express route definitions
├── services/         → Business logic
│   ├── skill.service.ts      → Core orchestration
│   ├── graph.service.ts      → Knowledge graph
│   ├── fuzzy.service.ts      → Fuse.js fuzzy search
│   ├── embedding.service.ts  → Embedding builder
│   └── ollama.service.ts     → Future AI enrichment
├── vector/           → LanceDB integration
├── embeddings/       → Transformers.js model management
├── utils/            → Logger, cache, scoring
├── data/             → Skill dataset (skills.json)
├── types/            → TypeScript interfaces
├── middleware/       → Error handling, validation
├── scripts/          → CLI tools
└── app.ts            → Express application entry
```

---

## 🧪 Scripts

| Script | Command | Description |
|--------|---------|-------------|
| Dev server | `npm run dev` | Start with hot reload |
| Build | `npm run build` | Compile TypeScript |
| Start | `npm start` | Run production build |
| Build embeddings | `npm run build:embeddings` | Generate vector embeddings |
| Seed | `npm run seed` | Validate skill dataset |
| Enrich | `npm run enrich` | AI enrichment (requires Ollama) |
| Lint | `npm run lint` | Run ESLint |
| Format | `npm run format` | Run Prettier |
| Clean | `npm run clean` | Remove dist and .lancedb |

---

## 🔧 Configuration

All config is in `.env`:

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3500` | Server port |
| `VECTOR_DB_PATH` | `./.lancedb` | LanceDB storage path |
| `EMBEDDING_MODEL` | `Xenova/all-MiniLM-L6-v2` | Transformers.js model |
| `RATE_LIMIT_MAX` | `100` | Max requests per window |
| `CACHE_TTL` | `300` | Cache TTL in seconds |

---

## 🐳 Docker

```bash
docker build -t skill-intelligence .
docker run -p 3500:3500 skill-intelligence
```

---

## 🚢 Deployment

Deployment configs are included for:

- **Render** → `render.yaml`
- **Railway** → `railway.json`
- **Fly.io** → `fly.toml`
- **Docker** → `Dockerfile`

All platforms support zero-cost free tiers.

---

## 🧠 Scoring Formula

```
finalScore = (vectorScore × 0.5) + (graphScore × 0.3) + (fuzzyScore × 0.2)
```

| Source | Weight | Method |
|--------|--------|--------|
| Vector | 50% | Semantic similarity via embeddings |
| Graph | 30% | Knowledge graph relationships |
| Fuzzy | 20% | Fuse.js string matching |

---

## 📦 Future npm Publishing

This architecture supports publishing as an npm package:

```bash
npm install skill-intelligence-engine
```

---

## 📄 License

MIT