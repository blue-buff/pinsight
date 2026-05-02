import "dotenv/config";
import express from "express";
import { configureCors } from "./middleware/cors.js";
import { askRouter } from "./routes/ask.js";
import { geocodeRouter } from "./routes/geocode.js";

const apiKey = process.env.DEEPSEEK_API_KEY;
if (!apiKey || apiKey === "your-deepseek-api-key-here") {
  console.error(
    "\n[aimap] DEEPSEEK_API_KEY is not set.\n" +
      "        1. cp backend/.env.example backend/.env\n" +
      "        2. Get a key at https://platform.deepseek.com/\n" +
      "        3. Edit backend/.env and paste your key.\n",
  );
  process.exit(1);
}

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || "127.0.0.1";

app.use(configureCors());
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, model: process.env.DEEPSEEK_MODEL });
});

app.use("/api/ask", askRouter);
app.use("/api/geocode", geocodeRouter);

app.listen(PORT, HOST, () => {
  console.log(`[aimap] backend listening on http://${HOST}:${PORT}`);
  console.log(`[aimap] model: ${process.env.DEEPSEEK_MODEL}`);
});
