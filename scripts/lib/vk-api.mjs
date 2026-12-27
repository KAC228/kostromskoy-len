/**
 * Минимальный клиент VK API для скриптов синхронизации Market.
 */

const API_VERSION = "5.199";
const DEFAULT_DELAY_MS = 350;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class VkApiError extends Error {
  constructor(message, { code, requestParams } = {}) {
    super(message);
    this.name = "VkApiError";
    this.code = code;
    this.requestParams = requestParams;
  }
}

export class VkApi {
  /**
   * @param {object} options
   * @param {string} options.accessToken
   * @param {number} [options.delayMs]
   */
  constructor({ accessToken, delayMs = DEFAULT_DELAY_MS }) {
    if (!accessToken) {
      throw new Error("VK_ACCESS_TOKEN не задан");
    }
    this.accessToken = accessToken;
    this.delayMs = delayMs;
    this.lastRequestAt = 0;
  }

  async call(method, params = {}) {
    const elapsed = Date.now() - this.lastRequestAt;
    if (elapsed < this.delayMs) {
      await sleep(this.delayMs - elapsed);
    }

    const body = new URLSearchParams({
      access_token: this.accessToken,
      v: API_VERSION,
      ...serializeParams(params),
    });

    const response = await fetch(`https://api.vk.com/method/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });

    this.lastRequestAt = Date.now();

    if (!response.ok) {
      throw new Error(`VK HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    if (data.error) {
      const { error_code, error_msg, request_params } = data.error;
      throw new VkApiError(`${error_code}: ${error_msg}`, {
        code: error_code,
        requestParams: request_params,
      });
    }

    return data.response;
  }

  async resolveGroupId(groupIdOrScreenName) {
    const value = String(groupIdOrScreenName).trim();
    if (/^\d+$/.test(value)) {
      return Number(value);
    }

    const response = await this.call("groups.getById", { group_id: value });
    const group = Array.isArray(response) ? response[0] : response?.groups?.[0];
    if (!group?.id) {
      throw new Error(`Не удалось найти сообщество: ${value}`);
    }
    return group.id;
  }

  /**
   * Загружает все товары Market с пагинацией.
   * @param {number} ownerId — положительный ID сообщества
   */
  async getAllMarketItems(ownerId) {
    const owner_id = -Math.abs(ownerId);
    const items = [];
    const count = 200;
    let offset = 0;

    while (true) {
      const response = await this.call("market.get", {
        owner_id,
        count,
        offset,
        extended: 0,
      });

      const batch = response?.items ?? [];
      items.push(...batch);

      if (batch.length < count) {
        break;
      }
      offset += count;
    }

    return items;
  }

  async editMarketItem(ownerId, itemId, fields) {
    const owner_id = -Math.abs(ownerId);
    return this.call("market.edit", {
      owner_id,
      item_id: itemId,
      ...fields,
    });
  }
}

function serializeParams(params) {
  const result = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) {
      continue;
    }
    if (Array.isArray(value)) {
      result[key] = value.join(",");
      continue;
    }
    result[key] = String(value);
  }
  return result;
}
