/**
 * Минимальный клиент Wildberries Content API для локальных скриптов.
 */

const API_BASE = "https://content-api.wildberries.ru";
const DEFAULT_DELAY_MS = 6500;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class WbApiError extends Error {
  constructor(message, { status, body } = {}) {
    super(message);
    this.name = "WbApiError";
    this.status = status;
    this.body = body;
  }
}

export class WbApi {
  /**
   * @param {object} options
   * @param {string} options.token
   * @param {number} [options.delayMs]
   */
  constructor({ token, delayMs = DEFAULT_DELAY_MS }) {
    if (!token) {
      throw new Error("WB_API_TOKEN обязателен");
    }
    this.token = token;
    this.delayMs = delayMs;
    this.lastRequestAt = 0;
  }

  async call(path, body = {}, { method = "POST" } = {}) {
    const elapsed = Date.now() - this.lastRequestAt;
    if (elapsed < this.delayMs) {
      await sleep(this.delayMs - elapsed);
    }

    const response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        Authorization: this.token,
        "Content-Type": "application/json",
      },
      body: method === "GET" ? undefined : JSON.stringify(body),
    });

    this.lastRequestAt = Date.now();
    const text = await response.text();
    let data;
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      throw new WbApiError(`WB: не JSON (${response.status})`, {
        status: response.status,
        body: text,
      });
    }

    if (!response.ok) {
      const message =
        data?.errorText || data?.message || data?.title || `WB HTTP ${response.status}`;
      throw new WbApiError(message, { status: response.status, body: data });
    }

    if (data?.error) {
      throw new WbApiError(data.errorText || "WB API error", {
        status: response.status,
        body: data,
      });
    }

    return data;
  }

  async getCardsList({ cursor = {}, filter = {}, limit = 100 } = {}) {
    return this.call("/content/v2/get/cards/list", {
      settings: {
        cursor: { limit, ...cursor },
        filter,
      },
    });
  }

  async listAllCards({ filter = {}, pageSize = 100 } = {}) {
    const cards = [];
    let updatedAt;
    let nmID;

    for (;;) {
      const cursor = { limit: pageSize };
      if (updatedAt !== undefined) {
        cursor.updatedAt = updatedAt;
        cursor.nmID = nmID;
      }

      const page = await this.getCardsList({ cursor, filter, limit: pageSize });
      const batch = page?.cards ?? [];
      cards.push(...batch);

      const next = page?.cursor;
      if (!next?.updatedAt || batch.length === 0) {
        break;
      }
      updatedAt = next.updatedAt;
      nmID = next.nmID;
    }

    return cards;
  }

  async getSubjectCharacteristics(subjectId) {
    return this.call(`/content/v2/object/charcs/${subjectId}`, {}, { method: "GET" });
  }

  async updateCards(cards) {
    return this.call("/content/v2/cards/update", cards);
  }

  async getCardErrors({ cursor = {}, limit = 100 } = {}) {
    return this.call("/content/v2/cards/error/list", {
      settings: {
        cursor: { limit, ...cursor },
      },
    });
  }
}
