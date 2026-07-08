import { INITIAL_CATEGORIES, INITIAL_MENU } from "./data/initial-data.js";

export interface LangMap { en: string; am: string; om?: string; }
export interface MenuItem { id: string; name: LangMap; description: LangMap; price: number; category: string; image: string; hidden: boolean; }
export interface Category { id: string; name: LangMap; order: number; }
export interface Table { id: string; number: number; location: string; status: string; activeOrderCount: number; }
export interface WaiterCall { tableId: string; count: number; lastCalledAt: number; }
export interface Settings { restaurantName: string; logo: string | null; adminPin: string; waiterPin: string; }
export interface OrderItem { menuItemId: string; name: LangMap; price: number; quantity: number; }
export type OrderStatus = "pending" | "preparing" | "ready" | "delivered" | "cancelled";
export interface Order { id: string; tableId: string; tableNumber: number; items: OrderItem[]; status: OrderStatus; createdAt: number; note?: string; }
export interface Review { id: string; tableId: string; tableNumber: number; mood: string | null; stars: number; comment: string; createdAt: number; }

export const store = {
  menu: [...INITIAL_MENU] as MenuItem[],
  categories: [...INITIAL_CATEGORIES] as Category[],
  tables: [] as Table[],
  waiterCalls: new Map<string, WaiterCall>(),
  orders: new Map<string, Order>(),
  menuClicks: new Map<string, number>(),
  reviews: [] as Review[],
  settings: {
    restaurantName: "AL-RISALA",
    logo: null,
    adminPin: "1234",
    waiterPin: "1234",
  } as Settings,
};

const ADMIN_TOKEN = "admin-token-alrisala-admin";
const WAITER_TOKEN = "admin-token-alrisala-waiter";

export function verifyToken(token: string): { valid: boolean; role: "admin" | "waiter" | null } {
  if (token === ADMIN_TOKEN) return { valid: true, role: "admin" };
  if (token === WAITER_TOKEN) return { valid: true, role: "waiter" };
  return { valid: false, role: null };
}

export function getTokenForRole(role: "admin" | "waiter"): string {
  return role === "admin" ? ADMIN_TOKEN : WAITER_TOKEN;
}

/** Accepts both admin and waiter tokens */
export function authMiddleware(req: any, res: any, next: any) {
  const auth = req.headers["authorization"] as string | undefined;
  if (!auth || !auth.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" }); return;
  }
  const { valid, role } = verifyToken(auth.slice(7));
  if (!valid) {
    res.status(401).json({ error: "Invalid token" }); return;
  }
  req.userRole = role;
  next();
}

/** Accepts only admin tokens */
export function adminOnly(req: any, res: any, next: any) {
  const auth = req.headers["authorization"] as string | undefined;
  if (!auth || !auth.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" }); return;
  }
  const { valid, role } = verifyToken(auth.slice(7));
  if (!valid) {
    res.status(401).json({ error: "Invalid token" }); return;
  }
  if (role !== "admin") {
    res.status(403).json({ error: "Admin access required" }); return;
  }
  req.userRole = role;
  next();
}
