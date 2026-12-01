import { dispatchDeliveryEmail, type ReminderStage } from "@/lib/delivery-email";

export type TrackedOrder = {
  id: string;
  email: string;
  name: string;
  phone: string;
  address: string;
  city: string;
  createdAtMs: number;
  deliveryStatus: "in_transit" | "delivered" | "not_delivered";
  sentStages: Set<ReminderStage>;
};

const globalStore = globalThis as unknown as {
  __atlasTrackedOrders?: Map<string, TrackedOrder>;
  __atlasNotifierInterval?: ReturnType<typeof setInterval>;
};

const trackedOrders = globalStore.__atlasTrackedOrders ?? new Map<string, TrackedOrder>();
globalStore.__atlasTrackedOrders = trackedOrders;

const HOURS_24_MS = 24 * 60 * 60 * 1000;
const HOURS_48_MS = 48 * 60 * 60 * 1000;
const HOURS_72_MS = 72 * 60 * 60 * 1000;

async function processDueOrderNotifications() {
  const now = Date.now();
  for (const order of trackedOrders.values()) {
    const elapsed = now - order.createdAtMs;

    if (order.deliveryStatus === "in_transit") {
      if (elapsed >= HOURS_24_MS && !order.sentStages.has("48h")) {
        order.sentStages.add("48h");
        void dispatchDeliveryEmail({
          email: order.email,
          name: order.name,
          phone: order.phone,
          orderId: order.id,
          address: order.address,
          city: order.city,
          stage: "48h",
        }).catch(() => {});
      }

      if (elapsed >= HOURS_48_MS && !order.sentStages.has("24h")) {
        order.sentStages.add("24h");
        void dispatchDeliveryEmail({
          email: order.email,
          name: order.name,
          phone: order.phone,
          orderId: order.id,
          address: order.address,
          city: order.city,
          stage: "24h",
        }).catch(() => {});
      }

      if (elapsed >= HOURS_72_MS && !order.sentStages.has("delivered")) {
        order.deliveryStatus = "delivered";
        order.sentStages.add("delivered");
        void dispatchDeliveryEmail({
          email: order.email,
          name: order.name,
          phone: order.phone,
          orderId: order.id,
          address: order.address,
          city: order.city,
          stage: "delivered",
        }).catch(() => {});
      }
    }
  }
}

export function ensureAutoNotifierStarted() {
  if (!globalStore.__atlasNotifierInterval) {
    globalStore.__atlasNotifierInterval = setInterval(() => {
      void processDueOrderNotifications();
    }, 60 * 1000);
  }
}

export function registerOrderForAutoNotifications(order: {
  id: string;
  email: string;
  name: string;
  phone: string;
  address: string;
  city: string;
}) {
  ensureAutoNotifierStarted();
  trackedOrders.set(order.id, {
    ...order,
    createdAtMs: Date.now(),
    deliveryStatus: "in_transit",
    sentStages: new Set<ReminderStage>(["72h"]),
  });
}

export function updateTrackedOrderDeliveryStatus(
  orderId: string,
  status: "delivered" | "not_delivered",
) {
  const existing = trackedOrders.get(orderId);
  if (existing) {
    existing.deliveryStatus = status;
    existing.sentStages.add(status);
  }
}
