/**
 * Минимальный клиент Wildberries Marketplace API (FBS-заказы).
 */

const API_BASE = "https://marketplace-api.wildberries.ru";
const MIN_INTERVAL_MS = 250;

export class WbMarketplaceApiError extends Error {
  constructor(message, { status, body } = {}) {
    super(message);
    this.name = "WbMarketplaceApiError";
    this.status = status;
    this.body = body;
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class WbMarketplaceApi {
  /**
   * @param {object} options
   * @param {string} options.token — токен с правами «Маркетплейс»
   * @param {number} [options.delayMs]
   */
  constructor({ token, delayMs = MIN_INTERVAL_MS }) {
    if (!token) {
      throw new Error("WB_API_TOKEN обязателен");
    }
    this.token = token;
    this.delayMs = delayMs;
    this.lastRequestAt = 0;
  }

  async call(path, { method = "GET", body } = {}) {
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
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    this.lastRequestAt = Date.now();
    const text = await response.text();
    let data;
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      throw new WbMarketplaceApiError(`WB Marketplace: не JSON (${response.status})`, {
        status: response.status,
        body: text,
      });
    }

    if (!response.ok) {
      const message =
        data?.message || data?.errorText || data?.title || `WB HTTP ${response.status}`;
      throw new WbMarketplaceApiError(message, { status: response.status, body: data });
    }

    return data;
  }

  /** Новые сборочные задания FBS. */
  async getNewOrders() {
    const data = await this.call("/api/v3/orders/new");
    return data?.orders ?? [];
  }
}
