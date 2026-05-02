import cors from "cors";

export function configureCors() {
  const origin = process.env.ALLOWED_ORIGIN || "http://localhost:5173";
  return cors({
    origin,
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
    exposedHeaders: ["Content-Type"],
    credentials: false,
  });
}
