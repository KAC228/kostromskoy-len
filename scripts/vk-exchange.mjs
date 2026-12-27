#!/usr/bin/env node
/**
 * Обмен code → access_token после vk-auth-url.mjs
 * npm run vk:exchange -- "https://oauth.vk.com/blank.html?code=...&device_id=..."
 */

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "./lib/load-env.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const PKCE_FILE = resolve(__dirname, "data/.vk-pkce.json");

loadEnv(ROOT);

function upsertEnvValue(key, value) {
  const envPath = resolve(ROOT, ".env.local");
  let content = existsSync(envPath) ? readFileSync(envPath, "utf8") : "";
  const line = `${key}=${value}`;
  const pattern = new RegExp(`^${key}=.*$`, "m");
  if (pattern.test(content)) {
    content = content.replace(pattern, line);
  } else if (content.length > 0) {
    content = `${content.replace(/\s*$/, "\n")}${line}\n`;
  } else {
    content = `${line}\n`;
  }
  writeFileSync(envPath, content, "utf8");
}

async function exchangeToken({ clientId, redirectUri, code, deviceId, verifier, state }) {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: clientId,
    code,
    code_verifier: verifier,
    device_id: deviceId,
    redirect_uri: redirectUri,
    state,
  });

  const endpoints = [
    "https://id.vk.com/oauth2/auth",
    "https://id.vk.ru/oauth2/auth",
  ];

  let lastError = null;
  for (const endpoint of endpoints) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    const data = await response.json();
    if (!data.error && data.access_token) {
      return data;
    }
    lastError = data.error_description || data.error || `HTTP ${response.status}`;
  }

  throw new Error(String(lastError));
}

async function testMarketToken(token) {
  const body = new URLSearchParams({
    access_token: token,
    v: "5.199",
    owner_id: "-195767844",
    count: "1",
  });
  const response = await fetch("https://api.vk.com/method/market.get", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  return response.json();
}

async function main() {
  const callbackUrl = process.argv[2];
  if (!callbackUrl) {
    console.error('Укажите URL: npm run vk:exchange -- "https://oauth.vk.com/blank.html?code=..."');
    process.exit(1);
  }

  if (!existsSync(PKCE_FILE)) {
    console.error("Сначала выполните: npm run vk:auth-url");
    process.exit(1);
  }

  const pkce = JSON.parse(readFileSync(PKCE_FILE, "utf8"));
  const url = new URL(callbackUrl);
  const code = url.searchParams.get("code");
  const deviceId = url.searchParams.get("device_id");
  const returnedState = url.searchParams.get("state");
  const error = url.searchParams.get("error");

  if (error) {
    throw new Error(url.searchParams.get("error_description") || error);
  }
  if (!code || !deviceId) {
    throw new Error("В URL нет code или device_id");
  }
  if (returnedState && returnedState !== pkce.state) {
    throw new Error("state не совпал");
  }

  const tokens = await exchangeToken({
    clientId: pkce.client_id,
    redirectUri: pkce.redirect_uri,
    code,
    deviceId,
    verifier: pkce.code_verifier,
    state: pkce.state,
  });

  upsertEnvValue("VK_ACCESS_TOKEN", tokens.access_token);
  if (tokens.refresh_token) {
    upsertEnvValue("VK_REFRESH_TOKEN", tokens.refresh_token);
  }
  upsertEnvValue("VK_DEVICE_ID", deviceId);

  console.log("Токен сохранён в .env.local");
  console.log("expires_in:", tokens.expires_in, "сек");

  const marketTest = await testMarketToken(tokens.access_token);
  if (marketTest.error) {
    console.warn(
      "\nВнимание: market.get пока не работает:",
      marketTest.error.error_code,
      marketTest.error.error_msg,
    );
    console.warn(
      "Включите права market/товары в настройках приложения VK ID → Доступы и повторите авторизацию.",
    );
  } else {
    console.log("market.get OK — можно запускать npm run vk:export");
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
