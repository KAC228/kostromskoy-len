#!/usr/bin/env node
/**
 * Шаг 1: сгенерировать ссылку VK ID (OAuth 2.1 + PKCE).
 * Шаг 2: npm run vk:exchange -- "URL_ПОСЛЕ_РАЗРЕШЕНИЯ"
 */

import { createHash, randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "./lib/load-env.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const PKCE_FILE = resolve(__dirname, "data/.vk-pkce.json");

loadEnv(ROOT);

function base64url(buffer) {
  return buffer
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function createPkce() {
  const verifier = base64url(randomBytes(48));
  const challenge = base64url(createHash("sha256").update(verifier).digest());
  return { verifier, challenge };
}

const clientId = process.env.VK_CLIENT_ID?.trim();
if (!clientId) {
  console.error("Задайте VK_CLIENT_ID в .env.local");
  process.exit(1);
}

const redirectUri =
  process.env.VK_REDIRECT_URI?.trim() || "https://oauth.vk.com/blank.html";
const scope =
  process.env.VK_SCOPE?.trim() ||
  "market,photos,groups,offline,wall,vkid.personal_info";

const { verifier, challenge } = createPkce();
const state = base64url(randomBytes(16));

mkdirSync(dirname(PKCE_FILE), { recursive: true });
writeFileSync(
  PKCE_FILE,
  JSON.stringify(
    {
      client_id: clientId,
      redirect_uri: redirectUri,
      code_verifier: verifier,
      state,
      created_at: new Date().toISOString(),
    },
    null,
    2,
  ),
  "utf8",
);

const params = new URLSearchParams({
  response_type: "code",
  client_id: clientId,
  redirect_uri: redirectUri,
  state,
  code_challenge: challenge,
  code_challenge_method: "S256",
  scope,
});

const authUrl = `https://id.vk.com/authorize?${params}`;

console.log("1) В настройках приложения VK ID добавьте Redirect URL:");
console.log(`   ${redirectUri}`);
console.log("\n2) В разделе «Доступы» включите нужные права (товары/market, фото и т.д.)");
console.log("\n3) Откройте ссылку (под админом группы linen44):\n");
console.log(authUrl);
console.log("\n4) После разрешения скопируйте ВЕСЬ URL из адресной строки и выполните:");
console.log('   npm run vk:exchange -- "ВСТАВЬТЕ_URL_СЮДА"');
