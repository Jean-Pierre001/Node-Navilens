import path from "node:path";

const root = path.join(import.meta.dirname, "..", "..");

export const config = {
  port: process.env.PORT || 3000,
  publicDir: path.join(root, "public"),
  jsqrDir: path.join(root, "node_modules", "jsqr", "dist"),
  dbFile: path.join(root, "data.db"),
  baseUrl: process.env.BASE_URL || process.env.RENDER_EXTERNAL_URL || "",
};