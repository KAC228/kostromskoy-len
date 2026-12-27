/**
 * Минимальный клиент Ozon Seller API для локальных скриптов.
 */

const API_BASE = "https://api-seller.ozon.ru";
const DEFAULT_DELAY_MS = 300;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class OzonApiError extends Error {
  constructor(message, { status, body } = {}) {
    super(message);
    this.name = "OzonApiError";
    this.status = status;
    this.body = body;
  }
}

export class OzonApi {
  /**
   * @param {object} options
   * @param {string} options.clientId
   * @param {string} options.apiKey
   * @param {number} [options.delayMs]
   */
  constructor({ clientId, apiKey, delayMs = DEFAULT_DELAY_MS }) {
    if (!clientId || !apiKey) {
      throw new Error("OZON_CLIENT_ID и OZON_API_KEY обязательны");
    }
    this.clientId = clientId;
    this.apiKey = apiKey;
    this.delayMs = delayMs;
    this.lastRequestAt = 0;
  }

  async call(path, body = {}) {
    const elapsed = Date.now() - this.lastRequestAt;
    if (elapsed < this.delayMs) {
      await sleep(this.delayMs - elapsed);
    }

    const response = await fetch(`${API_BASE}${path}`, {
      method: "POST",
      headers: {
        "Client-Id": this.clientId,
        "Api-Key": this.apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    this.lastRequestAt = Date.now();
    const text = await response.text();
    let data;
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      throw new OzonApiError(`Ozon: не JSON (${response.status})`, {
        status: response.status,
        body: text,
      });
    }

    if (!response.ok) {
      const message =
        data?.message || data?.error?.message || `Ozon HTTP ${response.status}`;
      throw new OzonApiError(message, { status: response.status, body: data });
    }

    return data;
  }

  async listProducts({ limit = 100, lastId = "", filter = {} } = {}) {
    return this.call("/v3/product/list", {
      filter: {
        visibility: "ALL",
        ...filter,
      },
      last_id: lastId,
      limit,
    });
  }

  async listAllProducts({ filter = {}, pageSize = 1000 } = {}) {
    const items = [];
    let lastId = "";

    for (;;) {
      const page = await this.listProducts({
        limit: pageSize,
        lastId,
        filter,
      });
      const batch = page?.result?.items ?? [];
      items.push(...batch);
      lastId = page?.result?.last_id ?? "";
      if (!lastId || batch.length === 0) {
        break;
      }
    }

    return items;
  }

  async getProductInfoList({ offerIds = [], productIds = [], skus = [] } = {}) {
    return this.call("/v3/product/info/list", {
      offer_id: offerIds,
      product_id: productIds,
      sku: skus,
    });
  }

  async getDescription(productId) {
    return this.call("/v1/product/info/description", {
      product_id: productId,
    });
  }

  async getProductAttributes(offerIds) {
    return this.call("/v4/product/info/attributes", {
      filter: { offer_id: offerIds },
      limit: Math.min(offerIds.length, 100),
    });
  }

  async updateAttributes(items) {
    return this.call("/v1/product/attributes/update", { items });
  }

  async getImportInfo(taskId) {
    return this.call("/v1/product/import/info", { task_id: taskId });
  }

  async importProducts(items) {
    return this.call("/v3/product/import", { items });
  }

  /**
   * Невыполненные FBS-отправления (ожидают сборки/отгрузки).
   * @param {object} options
   * @param {string} options.cutoffFrom — ISO, начало периода cutoff
   * @param {string} options.cutoffTo — ISO, конец периода cutoff
   * @param {string} [options.status]
   * @param {number} [options.pageSize]
   */
  async listUnfulfilledFbsPostings({
    cutoffFrom,
    cutoffTo,
    status,
    pageSize = 1000,
  } = {}) {
    const filter = {
      cutoff_from: cutoffFrom,
      cutoff_to: cutoffTo,
    };
    if (status) {
      filter.status = status;
    }

    const postings = [];
    let offset = 0;

    for (;;) {
      const page = await this.call("/v3/posting/fbs/unfulfilled/list", {
        dir: "ASC",
        filter,
        limit: pageSize,
        offset,
        with: {
          analytics_data: false,
          barcodes: false,
          financial_data: false,
        },
      });

      const batch = page?.result?.postings ?? [];
      postings.push(...batch);
      offset += batch.length;

      const total = page?.result?.count ?? batch.length;
      if (batch.length === 0 || offset >= total) {
        break;
      }
    }

    return postings;
  }

  async getProductPrices({ offerIds = [], productIds = [], limit = 1000, lastId = "" } = {}) {
    const filter = { visibility: "ALL" };
    if (offerIds.length > 0) {
      filter.offer_id = offerIds;
    }
    if (productIds.length > 0) {
      filter.product_id = productIds;
    }
    return this.call("/v5/product/info/prices", {
      filter,
      limit,
      last_id: lastId,
    });
  }

  async listPricesForOffers(offerIds, { pageSize = 1000 } = {}) {
    const items = [];
    for (let i = 0; i < offerIds.length; i += pageSize) {
      const chunk = offerIds.slice(i, i + pageSize);
      const page = await this.getProductPrices({ offerIds: chunk, limit: pageSize });
      items.push(...(page?.items ?? []));
    }
    return items;
  }

  async updateProductDiscount({ productId, discount }) {
    return this.call("/v1/product/update/discount", {
      product_id: productId,
      discount,
    });
  }

  async importPrices(prices) {
    return this.call("/v1/product/import/prices", { prices });
  }
}
