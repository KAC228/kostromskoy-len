export type OutboundChannel =
  | "wildberries"
  | "ozon"
  | "vk"
  | "phone"
  | "yandex_map"
  | "google_map"
  | "contact_form";

export type AnalyticsEvent = {
  event: "outbound_click" | "page_view" | "contact_submit";
  channel?: OutboundChannel;
  label?: string;
  path?: string;
};

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
    gtag?: (...args: unknown[]) => void;
    ym?: (id: number, method: string, ...args: unknown[]) => void;
  }
}

export function trackEvent(payload: AnalyticsEvent) {
  if (typeof window === "undefined") return;

  const detail = {
    ...payload,
    timestamp: new Date().toISOString(),
  };

  window.dataLayer = window.dataLayer ?? [];
  window.dataLayer.push(detail);

  if (typeof window.gtag === "function") {
    window.gtag("event", payload.event, {
      event_category: payload.channel ?? "site",
      event_label: payload.label,
      page_path: payload.path ?? window.location.pathname,
    });
  }

  const ymId = process.env.NEXT_PUBLIC_YM_ID;
  if (ymId && typeof window.ym === "function") {
    window.ym(Number(ymId), "reachGoal", payload.event, detail);
  }

  if (process.env.NODE_ENV === "development") {
    console.info("[analytics]", detail);
  }
}

export function trackOutbound(
  channel: OutboundChannel,
  label?: string
) {
  trackEvent({
    event: "outbound_click",
    channel,
    label,
    path: typeof window !== "undefined" ? window.location.pathname : undefined,
  });
}
