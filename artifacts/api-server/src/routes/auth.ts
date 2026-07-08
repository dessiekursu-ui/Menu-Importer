import { Router } from "express";
import { store, getTokenForRole } from "./store.js";

const router = Router();

router.post("/auth/login", (req, res) => {
  const { role, pin } = req.body as { role?: string; pin?: string };
  if (!role || !pin) { res.status(400).json({ error: "Missing role or pin" }); return; }

  if (role === "admin" && pin === store.settings.adminPin) {
    res.json({ token: getTokenForRole("admin"), role: "admin" }); return;
  }
  if (role === "waiter" && pin === store.settings.waiterPin) {
    res.json({ token: getTokenForRole("waiter"), role: "waiter" }); return;
  }
  res.status(401).json({ error: "Wrong PIN" });
});

export default router;
