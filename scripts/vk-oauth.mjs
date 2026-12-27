#!/usr/bin/env node
/**
 * Получение пользовательского токена VK через VK ID (OAuth 2.1 + PKCE).
 *
 * Перед запуском:
 * 1. Создайте Web-приложение в VK ID (id.vk.com)
 * 2. Базовый домен: localhost
 * 3. Redirect URL: http://localhost
 * 4. Добавьте в .env.local: VK_CLIENT_ID=...
 *
 * Запуск: npm run vk:oauth
 */

import { createServer } from "node:http";
import { createHash, randomBytes } from "node:crypto";
import { writeFileSync, readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "./lib/load-env.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const REDIRECT_URI = "http://localhost";
const PORT = 80;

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

async function exchangeCode({ clientId, code, deviceId, codeVerifier }) {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: clientId,
    code,
    code_verifier: codeVerifier,
    device_id: deviceId,
    redirect_uri: REDIRECT_URI,
  });

  const response = await fetch("https://id.vk.ru/oauth2/auth", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  const data = await response.json();
  if (!response.ok || data.error) {
    throw new Error(
      data.error_description || data.error || `HTTP ${response.status}`,
    );
  }
  return data;
}

function buildAuthorizeUrl({ clientId, state, challenge }) {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: REDIRECT_URI,
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    scope: "vkid.personal_info",
  });
  return `https://id.vk.ru/authorize?${params}`;
}

async function main() {
  const clientId = process.env.VK_CLIENT_ID?.trim();
  if (!clientId) {
    console.error(
      "Задайте VK_CLIENT_ID в .env.local (ID приложения из кабинета VK ID)",
    );
    process.exit(1);
  }

  const { verifier, challenge } = createPkce();
  const state = base64url(randomBytes(16));
  const authUrl = buildAuthorizeUrl({ clientId, state, challenge });

  console.log("Откроется авторизация VK ID.");
  console.log("Если браузер не открылся — перейдите по ссылке:\n");
  console.log(authUrl);
  console.log("\nОжидаю callback на http://localhost ...\n");

  await new Promise((resolvePromise, reject) => {
    const server = createServer(async (req, res) => {
      try {
        const url = new URL(req.url ?? "/", REDIRECT_URI);
        const code = url.searchParams.get("code");
        const deviceId = url.searchParams.get("device_id");
        const returnedState = url.searchParams.get("state");
        const error = url.searchParams.get("error");

        if (error) {
          throw new Error(url.searchParams.get("error_description") || error);
        }

        if (!code || !deviceId) {
          res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
          res.end("Нет code или device_id в ответе VK");
          return;
        }

        if (returnedState !== state) {
          throw new Error("state не совпал — возможная подмена запроса");
        }

        const tokens = await exchangeCode({
          clientId,
          code,
          deviceId,
          codeVerifier: verifier,
        });

        upsertEnvValue("VK_ACCESS_TOKEN", tokens.access_token);
        if (tokens.refresh_token) {
          upsertEnvValue("VK_REFRESH_TOKEN", tokens.refresh_token);
        }
        if (deviceId) {
          upsertEnvValue("VK_DEVICE_ID", deviceId);
        }

        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(
          "<html><body><h1>Токен сохранён</h1><p>Можно закрыть вкладку и вернуться в терминал.</p></body></html>",
        );

        server.close();
        console.log("Токен сохранён в .env.local");
        console.log("Срок жизни access_token:", tokens.expires_in, "сек");
        if (tokens.refresh_token) {
          console.log("Refresh token тоже сохранён.");
        }
        resolvePromise();
      } catch (err) {
        res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
        res.end(String(err instanceof Error ? err.message : err));
        server.close();
        reject(err);
      }
    });

    server.on("error", (err) => {
      if (err.code === "EACCES" || err.code === "EADDRINUSE") {
        reject(
          new Error(
            `Не удалось запустить сервер на порту ${PORT}. Запустите терминал от администратора или используйте legacy-ссылку из docs/VK_MARKET_SYNC.md`,
          ),
        );
        return;
      }
      reject(err);
    });

    server.listen(PORT, "127.0.0.1", () => {
      import("node:child_process").then(({ exec }) => {
        exec(`start "" "${authUrl}"`);
      });
    });
  });
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
