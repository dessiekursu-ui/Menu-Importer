import { Router } from "express";
import { store } from "./store.js";
import type { Order, OrderItem, OrderStatus, Review } from "./store.js";
import { saveReviews } from "../lib/persist.js";

const router = Router();

router.get("/orders", (_req, res) => {
  const orders = Array.from(store.orders.values())
    .sort((a, b) => b.createdAt - a.createdAt);
  res.json(orders);
});

router.post("/orders", (req, res) => {
  const { tableId, tableNumber, items, note, rating, mood, isReviewOnly } = req.body as {
    tableId: string;
    tableNumber: number;
    items: OrderItem[];
    note?: string;
    rating?: number;
    mood?: string;
    isReviewOnly?: boolean;
  };

  if (isReviewOnly) {
    const review: Review = {
      id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tableId: tableId || "unknown",
      tableNumber: tableNumber ?? 0,
      mood: mood ?? null,
      stars: rating ?? 0,
      comment: note ?? "",
      createdAt: Date.now(),
    };
    store.reviews.push(review);
    saveReviews(store.reviews);
    res.status(201).json(review);
    return;
  }

  if (!tableId || !items?.length) {
    res.status(400).json({ error: "Missing tableId or items" });
    return;
  }
  const id = `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const order: Order = {
    id,
    tableId,
    tableNumber: tableNumber ?? 0,
    items,
    status: "pending",
    createdAt: Date.now(),
    note,
  };
  store.orders.set(id, order);
  res.status(201).json(order);
});

router.patch("/orders/:id/status", (req, res) => {
  const order = store.orders.get(req.params.id);
  if (!order) { res.status(404).json({ error: "Order not found" }); return; }
  const { status } = req.body as { status: OrderStatus };
  const valid: OrderStatus[] = ["pending", "preparing", "ready", "delivered", "cancelled"];
  if (!valid.includes(status)) { res.status(400).json({ error: "Invalid status" }); return; }
  order.status = status;
  if (status === "delivered" || status === "cancelled") {
    setTimeout(() => store.orders.delete(order.id), 5 * 60_000);
  }
  res.json(order);
});

router.delete("/orders/:id", (req, res) => {
  store.orders.delete(req.params.id);
  res.status(204).end();
});

export default router;
