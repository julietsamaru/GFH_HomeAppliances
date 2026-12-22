export const STAFF_STORAGE_PREFIX = "gfa-homeappliances-staff-";
export const SHOP_STORAGE_PREFIX = "gfa-homeappliances-shop-";

export type OnlineOrderStatus = "Order placed" | "Confirmed" | "Packed" | "Out for delivery" | "Delivered" | "Cancelled";

export interface CatalogProduct {
  id: number;
  sku: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  stock: number;
  rating: number;
  sold: number;
  power: string;
  energyRating: string;
  capacity: string;
  warranty: string;
  inTheBox: string[];
  description: string;
  visual: "fridge" | "washer" | "aircon" | "cooker" | "purifier" | "kettle" | "blender" | "freezer" | "vacuum" | "handheld" | "microwave";
}

export interface OnlineOrderLine {
  productId: number;
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface OnlineOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  phone: string;
  address: string;
paymentMethod: "Cash on Delivery" | "Cash on Pickup" | "GCash" | "Maya" | "Card" | "Bank transfer";
  lines: OnlineOrderLine[];
  subtotal?: number;
  deliveryFee?: number;
  deliveryLocationId?: number | null;
  deliveryLocationName?: string;
  deliveryLocationCode?: string;
  total: number;
  status: OnlineOrderStatus;
  createdAt: string;
}

export const catalog: CatalogProduct[] = [
  { id: 1, sku: "GFA-K-R500", name: "ArcticPro 500L Inverter Refrigerator", brand: "ArcticPro", category: "Refrigerators", price: 48_990, stock: 102, rating: 4.8, sold: 286, power: "120W inverter", energyRating: "DOE 5-star", capacity: "500L", warranty: "2 years parts and labour; 5 years compressor", inTheBox: ["Refrigerator", "Ice tray", "Egg tray", "User guide"], description: "Twin-cooling inverter refrigerator with VarioFresh humidity control for Philippine households.", visual: "fridge" },
  { id: 2, sku: "GFA-L-W9FL", name: "FreshWave 9kg Front-Load Washer", brand: "FreshWave", category: "Laundry", price: 26_990, stock: 142, rating: 4.9, sold: 412, power: "2,000W", energyRating: "DOE 5-star", capacity: "9kg", warranty: "2 years comprehensive; 10 years motor", inTheBox: ["Washer", "Inlet hose", "Drain hose", "User guide"], description: "Direct-drive washer with steam sanitise and fourteen wash programmes.", visual: "washer" },
  { id: 3, sku: "GFA-C-AC24", name: "ClearAir 2.5HP Inverter Split AC", brand: "ClearAir", category: "Air Conditioners", price: 42_500, stock: 38, rating: 4.7, sold: 198, power: "2,200W cooling", energyRating: "CSPF 5.4", capacity: "24,000 BTU", warranty: "1 year parts; 5 years compressor", inTheBox: ["Indoor unit", "Outdoor unit", "Remote", "Installation kit"], description: "Wi-Fi inverter cooling with PM2.5 filtration for rooms up to 35mÂ².", visual: "aircon" },
  { id: 4, sku: "GFA-K-IH3", name: "NovaCook 3-Zone Induction Hob", brand: "NovaCook", category: "Kitchen", price: 8_490, stock: 97, rating: 4.6, sold: 143, power: "6,600W combined", energyRating: "High efficiency induction", capacity: "3 zones", warranty: "1 year parts and labour", inTheBox: ["Induction hob", "Mounting clips", "User guide"], description: "Three-zone induction hob with child lock, boost mode and timer.", visual: "cooker" },
  { id: 5, sku: "GFA-C-AP360", name: "SlimFlow 360Â° HEPA Air Purifier", brand: "SlimFlow", category: "Air Care", price: 6_290, stock: 64, rating: 4.8, sold: 354, power: "55W", energyRating: "Energy-saving auto mode", capacity: "Up to 50mÂ²", warranty: "1 year parts and labour", inTheBox: ["Air purifier", "H13 HEPA filter", "User guide"], description: "H13 HEPA, activated carbon and UV-C filtration with PM2.5 display.", visual: "purifier" },
  { id: 6, sku: "GFA-S-K1500", name: "BrewMaster Rapid Kettle", brand: "BrewMaster", category: "Small Appliances", price: 1_290, stock: 220, rating: 4.7, sold: 892, power: "1,500W", energyRating: "Auto shut-off", capacity: "1.7L", warranty: "1 year replacement warranty", inTheBox: ["Kettle", "360Â° base", "User guide"], description: "Fast-boil stainless steel kettle with dry-boil protection.", visual: "kettle" },
  { id: 7, sku: "GFA-S-BL2P", name: "VoltBlend Pro 2L Blender", brand: "VoltBlend", category: "Small Appliances", price: 3_490, stock: 76, rating: 4.5, sold: 231, power: "1,200W", energyRating: "Variable speed motor", capacity: "2L", warranty: "1 year parts and labour", inTheBox: ["Motor base", "2L jar", "Tamper", "Recipe guide"], description: "High-speed blender for smoothies, sauces and crushed ice.", visual: "blender" },
  { id: 8, sku: "GFA-K-CF650", name: "IceCraft 650L Chest Freezer", brand: "IceCraft", category: "Freezers", price: 32_990, stock: 24, rating: 4.7, sold: 97, power: "180W inverter", energyRating: "DOE 4-star", capacity: "650L", warranty: "2 years parts; 5 years compressor", inTheBox: ["Chest freezer", "2 baskets", "Drain plug", "User guide"], description: "Large-capacity inverter freezer with fast-freeze and lockable lid.", visual: "freezer" },
  { id: 9, sku: "GFA-P-IPL1", name: "GlowSkin IPL", brand: "GlowSkin", category: "Personal Care", price: 5_690, stock: 43, rating: 4.6, sold: 86, power: "28W", energyRating: "Energy-efficient pulse mode", capacity: "300,000 flashes", warranty: "1 year manufacturing defect warranty", inTheBox: ["IPL handset", "Power adapter", "Protective glasses", "User guide"], description: "Home-use IPL handset with five intensity levels and a skin-tone sensor.", visual: "handheld" },
  { id: 11, sku: "GFA-L-W6TT", name: "AquaWash 6kg Twin Tub", brand: "AquaWash", category: "Laundry & Cleaning", price: 9_990, stock: 15, rating: 4.5, sold: 122, power: "1,300W", energyRating: "Efficient manual-fill wash", capacity: "6kg wash / 4.5kg spin", warranty: "1 year parts and labour; 2 years motor", inTheBox: ["Twin tub washer", "Inlet hose", "Drain hose", "User guide"], description: "Semi-automatic twin tub washer with separate wash and spin drums.", visual: "washer" },
  { id: 13, sku: "GFA-L-VC22", name: "CycloneVac 2200W Bagless Vacuum Cleaner", brand: "CycloneVac", category: "Laundry & Cleaning", price: 6_490, stock: 58, rating: 4.7, sold: 74, power: "2,200W", energyRating: "Cyclonic bagless efficiency", capacity: "2.5L dust bin", warranty: "1 year parts and labour", inTheBox: ["Vacuum cleaner", "Telescopic tube", "Floor head", "Crevice tool"], description: "High-suction bagless vacuum with washable HEPA filter and cyclonic separation.", visual: "vacuum" },
  { id: 14, sku: "GFA-P-HD22", name: "SilkAir 2200W Ionic Hair Dryer", brand: "SilkAir", category: "Personal Care", price: 2_190, stock: 90, rating: 4.8, sold: 168, power: "2,200W", energyRating: "Quick-dry ionic airflow", capacity: "3 heat / 2 speed settings", warranty: "1 year replacement warranty", inTheBox: ["Hair dryer", "Concentrator nozzle", "Diffuser", "User guide"], description: "Salon-power ionic hair dryer with cool shot and overheat protection.", visual: "handheld" },
  { id: 15, sku: "GFA-K-MW25", name: "ChefMate 25L Digital Microwave Oven", brand: "ChefMate", category: "Kitchen", price: 7_490, stock: 34, rating: 4.7, sold: 93, power: "900W microwave output", energyRating: "Eco standby mode", capacity: "25L", warranty: "1 year parts and labour", inTheBox: ["Microwave oven", "Glass turntable", "Roller ring", "User guide"], description: "Digital microwave with eight auto menus, defrost controls and child lock.", visual: "microwave" },
];

const ORDER_COOKIE = `${SHOP_STORAGE_PREFIX}online-orders`;

export function readOnlineOrders(): OnlineOrder[] {
  if (typeof document === "undefined") return [];
  const raw = document.cookie.split("; ").find((entry) => entry.startsWith(`${ORDER_COOKIE}=`))?.split("=")[1];
  if (!raw) return [];
  try {
    return JSON.parse(decodeURIComponent(raw)) as OnlineOrder[];
  } catch {
    return [];
  }
}

export function publishOnlineOrder(order: OnlineOrder): void {
  const orders = [order, ...readOnlineOrders()].slice(0, 12);
  document.cookie = `${ORDER_COOKIE}=${encodeURIComponent(JSON.stringify(orders))}; path=/; max-age=2592000; SameSite=Lax`;
}

export function updateOnlineOrderStatus(orderNumber: string, status: OnlineOrderStatus): void {
  const orders = readOnlineOrders().map((order) => order.orderNumber === orderNumber ? { ...order, status } : order);
  document.cookie = `${ORDER_COOKIE}=${encodeURIComponent(JSON.stringify(orders))}; path=/; max-age=2592000; SameSite=Lax`;
}

export function availableStock(productId: number): number {
  const product = catalog.find((item) => item.id === productId);
  const reserved = readOnlineOrders().flatMap((order) => order.lines).filter((line) => line.productId === productId).reduce((sum, line) => sum + line.quantity, 0);
  return Math.max(0, (product?.stock ?? 0) - reserved);
}
