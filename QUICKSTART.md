# AIMAP — Quickstart

Click anywhere on a 3D Earth, get an AI-streamed story about that place.

## What you need

- **Node.js 20+** — install from [nodejs.org](https://nodejs.org/) (LTS is fine).
- **pnpm** — once Node is installed, run:
  ```bash
  corepack enable
  corepack prepare pnpm@latest --activate
  ```
- **A DeepSeek API key** — free signup at [platform.deepseek.com](https://platform.deepseek.com/).
  New accounts get free credits; casual play burns fractions of a cent per question.

## Run it

```bash
# 1. Setup (installs deps + creates backend/.env)
pnpm setup

# 2. Open backend/.env in any editor and paste your DeepSeek key:
#    DEEPSEEK_API_KEY=sk-xxxxxxxxxxxxxxxxxx

# 3. Start it
pnpm dev
```

Then open <http://127.0.0.1:5173>.

- Drag to rotate the globe, scroll to zoom.
- Click anywhere on Earth → a glass dialog opens and streams a story about that spot.
- Top-right pill switches between Auto / English / 中文 reply language.
- Top-right menu icon opens a sidebar of every place you've explored — click an entry to fly back.
- Pins and conversations persist locally (browser `localStorage`); reload and they're still there.

## If something breaks

| Symptom | Fix |
|---|---|
| `pnpm: command not found` | Run `corepack enable && corepack prepare pnpm@latest --activate`. |
| `Node X is too old` from `pnpm setup` | Install Node 20+ from nodejs.org. |
| Backend exits with `DEEPSEEK_API_KEY is not set` | Open `backend/.env`, paste a real key from platform.deepseek.com, save, re-run `pnpm dev`. |
| `EADDRINUSE` on port 3001 or 5173 | Some other app is using the port. Kill it, or change `PORT` in `backend/.env` (and the proxy target in `frontend/vite.config.ts`). |
| Globe textures don't load | First load fetches from `unpkg.com`. If your network blocks it, try a different network. |

That's it — have fun.

---

## 中文速览

需要 Node 20+ 和 pnpm，再去 [platform.deepseek.com](https://platform.deepseek.com/) 申请一个 API key（新账号有免费额度，玩起来基本不花钱）。

```bash
pnpm setup        # 装依赖、生成 backend/.env
# 打开 backend/.env，把你的 DEEPSEEK_API_KEY 填进去
pnpm dev          # 启动前后端
```

然后访问 <http://127.0.0.1:5173>，在地球上随便点哪都行——会弹出一个玻璃对话框，给你流式讲那个地方的历史地理。右上角小圆胶囊切换 Auto / EN / 中文。
