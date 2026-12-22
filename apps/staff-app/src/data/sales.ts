// Home Appliances sales & customers â€” mock seed data (stands in for future
// Supabase `customers`, `sales_orders`, `sales_order_lines` and
// `service_requests` tables, Â§7). Order totals are derived from line items in
// the UI layer, not trusted from this seed.
import type { OrderStatus } from "../design-system/status";
export type { OrderStatus };

export const DIVISION = "home-appliances" as const;

export type CustomerType = "Retail Buyer" | "Dealer" | "Distributor" | "Direct Consumer";
export type Segment      = "VIP" | "High Value" | "Standard" | "New" | "At Risk";
export type SRStatus     = "Open" | "In Progress" | "Resolved";

export interface OrderLine { productId: number; productName: string; sku: string; qty: number; unitPrice: number; }
export interface SalesOrder {
  id: number; orderNumber: string; customerId: number; customerName: string;
  date: string; items: OrderLine[]; total: number; status: OrderStatus;
  installment: boolean; warrantyAddon: boolean; installation: string; notes: string;
  deliveryFee?: number;
  deliveryLocationName?: string;
  deliveryAddress?: string;
  deliveryPhone?: string;
  cashReceived?: number;
  changeDue?: number;
}
export interface ServiceRequest {
  id: number; reqNumber: string; customerId: number; customerName: string;
  product: string; sku: string; issue: string; status: SRStatus; date: string; tech: string;
}
export interface ActivityEntry { id: number; type: string; text: string; date: string; user: string; }
export interface Customer {
  id: number; name: string; type: CustomerType; segment: Segment;
  contactPerson: string; email: string; phone: string; address: string;
  creditTerms: string; creditLimit: number; orderFreq: string;
  lifetimeValue: number; avgOrderSize: number; totalOrders: number;
  joinDate: string; notes: string; activity: ActivityEntry[];
}


/* â”€â”€â”€ Catalogue (mirrors Inventory/Products) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
/* â”€â”€â”€ Seed data â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
export const CUSTOMERS: Customer[] = [
  { id: 1, name: "Metro Appliance Hub", type: "Dealer", segment: "VIP", contactPerson: "Reynaldo Cruz", email: "r.cruz@metroappliance.ph", phone: "+63 2 8812 0011", address: "120 Shaw Blvd, Mandaluyong, Metro Manila", creditTerms: "Net 30", creditLimit: 2_000_000, orderFreq: "Weekly", lifetimeValue: 14_820_000, avgOrderSize: 380_000, totalOrders: 39, joinDate: "2019-03-14", notes: "Flagship dealer for Metro Manila. Priority stock allocation during peak season.", activity: [
    { id: 1, type: "order",   text: "Order ORD-28841 confirmed â€” 14 units FreshWave Washer", date: "2026-09-09 09:12", user: "Maria Santos" },
    { id: 2, type: "note",    text: "Q4 volume commitment signed â€” 500+ units guaranteed", date: "2026-09-01 14:00", user: "Anika Kowalski" },
    { id: 3, type: "warranty",text: "WC-1141 resolved â€” FreshWave PCB replaced", date: "2026-08-22 11:30", user: "James Park" },
    { id: 4, type: "order",   text: "Order ORD-28680 delivered â€” 31 units ArcticPro Fridge", date: "2026-08-26 10:00", user: "Maria Santos" },
  ]},
  { id: 2, name: "Southern Home Center", type: "Distributor", segment: "High Value", contactPerson: "Luz Paglinawan", email: "l.paglinawan@southernhome.com", phone: "+63 82 227 8800", address: "45 Magsaysay Ave, Davao City", creditTerms: "Net 45", creditLimit: 5_000_000, orderFreq: "Bi-weekly", lifetimeValue: 28_440_000, avgOrderSize: 710_000, totalOrders: 40, joinDate: "2017-08-22", notes: "Covers Mindanao distribution. Key account for cooling products Q1â€“Q3.", activity: [
    { id: 1, type: "order",   text: "Order ORD-28838 fulfilled â€” 22 ArcticPro + 10 IceCraft", date: "2026-09-08 14:00", user: "Priya Nair" },
    { id: 2, type: "note",    text: "Requested exclusivity for Davao City â€” under review", date: "2026-09-04 09:00", user: "Anika Kowalski" },
    { id: 3, type: "order",   text: "Order ORD-28700 paid â€” â‚±1,242,000 received", date: "2026-09-01 16:00", user: "Maria Santos" },
  ]},
  { id: 3, name: "Visayas Retail Group", type: "Retail Buyer", segment: "High Value", contactPerson: "Eduardo Salazar", email: "e.salazar@visayasretail.com", phone: "+63 32 232 4400", address: "88 OsmeÃ±a Blvd, Cebu City", creditTerms: "Net 30", creditLimit: 1_500_000, orderFreq: "Monthly", lifetimeValue: 9_620_000, avgOrderSize: 240_000, totalOrders: 40, joinDate: "2020-05-10", notes: "Primarily buys kitchen and laundry category. Seasonal spikes in Q2.", activity: [
    { id: 1, type: "order",   text: "Order ORD-28799 confirmed â€” 6 ClearAir AC units", date: "2026-09-05 11:00", user: "Priya Nair" },
    { id: 2, type: "warranty",text: "WC-1142 filed â€” IceCraft compressor issue", date: "2026-09-05 09:30", user: "James Park" },
  ]},
  { id: 4, name: "QuickShop Electronics", type: "Dealer", segment: "Standard", contactPerson: "Mia Fernandez", email: "m.fernandez@quickshop.ph", phone: "+63 49 831 2200", address: "22 Rizal St, Calamba, Laguna", creditTerms: "Net 15", creditLimit: 800_000, orderFreq: "Monthly", lifetimeValue: 3_840_000, avgOrderSize: 160_000, totalOrders: 24, joinDate: "2022-01-18", notes: "Growing dealer in Laguna corridor. Mostly small appliances.", activity: [
    { id: 1, type: "order",   text: "Order ORD-28820 pending â€” 22 BrewMaster Kettles", date: "2026-09-09 08:00", user: "Maria Santos" },
  ]},
  { id: 5, name: "Bright Living Stores", type: "Retail Buyer", segment: "Standard", contactPerson: "Karen Uy", email: "k.uy@brightliving.ph", phone: "+63 2 8755 6600", address: "Stall 4B, Trinoma Mall, QC", creditTerms: "Net 30", creditLimit: 600_000, orderFreq: "Monthly", lifetimeValue: 2_110_000, avgOrderSize: 105_000, totalOrders: 20, joinDate: "2021-09-01", notes: "Retail outlet â€” tends to order in sync with mall promotions.", activity: [
    { id: 1, type: "note",    text: "Requested extended warranty add-on for all AC units", date: "2026-09-02 10:30", user: "Anika Kowalski" },
    { id: 2, type: "order",   text: "Order ORD-28780 delivered â€” 5 SlimFlow Purifiers", date: "2026-09-01 14:00", user: "Priya Nair" },
  ]},
  { id: 6, name: "NorthStar Home Depot", type: "Distributor", segment: "VIP", contactPerson: "Antonio Lim", email: "a.lim@northstarhome.com", phone: "+63 72 442 5500", address: "789 MacArthur Hwy, Dagupan, Pangasinan", creditTerms: "Net 60", creditLimit: 8_000_000, orderFreq: "Weekly", lifetimeValue: 42_800_000, avgOrderSize: 980_000, totalOrders: 44, joinDate: "2015-11-03", notes: "Top distributor for North Luzon. Key stakeholder for annual volume rebate.", activity: [
    { id: 1, type: "order",   text: "Order ORD-28900 confirmed â€” bulk cooling units pre-season", date: "2026-09-08 16:00", user: "Anika Kowalski" },
    { id: 2, type: "note",    text: "Volume rebate Q3 processed â€” â‚±420,000 credit note", date: "2026-09-03 09:00", user: "Anika Kowalski" },
    { id: 3, type: "order",   text: "Order ORD-28811 paid â€” â‚±2,140,000 received", date: "2026-09-02 10:00", user: "Maria Santos" },
  ]},
  { id: 7, name: "Anna Reyes", type: "Direct Consumer", segment: "New", contactPerson: "Anna Reyes", email: "anna.reyes@gmail.com", phone: "+63 917 812 4488", address: "14 Sampaguita St, Las PiÃ±as, Metro Manila", creditTerms: "COD", creditLimit: 0, orderFreq: "One-time", lifetimeValue: 48_990, avgOrderSize: 48_990, totalOrders: 1, joinDate: "2026-09-07", notes: "First purchase â€” ArcticPro fridge via website.", activity: [
    { id: 1, type: "order",   text: "Order ORD-28908 placed â€” ArcticPro 500L Refrigerator", date: "2026-09-07 18:44", user: "Web Portal" },
  ]},
  { id: 8, name: "PeakHome Appliances", type: "Dealer", segment: "At Risk", contactPerson: "Jun Santos", email: "j.santos@peakhome.ph", phone: "+63 35 522 1100", address: "56 Lacson St, Bacolod City", creditTerms: "Net 30", creditLimit: 700_000, orderFreq: "Quarterly", lifetimeValue: 1_820_000, avgOrderSize: 91_000, totalOrders: 20, joinDate: "2021-03-20", notes: "Order frequency dropping â€” last order 3 months ago. Engagement call scheduled.", activity: [
    { id: 1, type: "note",    text: "Engagement call completed â€” pricing sensitivity flagged", date: "2026-09-01 11:00", user: "Anika Kowalski" },
    { id: 2, type: "order",   text: "Order ORD-28490 paid â€” last transaction on file", date: "2026-06-10 09:00", user: "Maria Santos" },
  ]},
];

export const INITIAL_ORDERS: SalesOrder[] = [
  { id: 1,  orderNumber: "ORD-28908", customerId: 7, customerName: "Anna Reyes",          date: "2026-09-07", items: [{ productId: 1, productName: "ArcticPro 500L Refrigerator", sku: "GFA-K-R500", qty: 1, unitPrice: 48990 }], total: 48990,   status: "Confirmed",  installment: true,  warrantyAddon: true,  installation: "2026-09-14", notes: "Customer requested morning delivery." },
  { id: 2,  orderNumber: "ORD-28900", customerId: 6, customerName: "NorthStar Home Depot",date: "2026-09-08", items: [{ productId: 3, productName: "ClearAir 24000 BTU Inverter AC", sku: "GFA-C-AC24", qty: 20, unitPrice: 37800 }, { productId: 5, productName: "SlimFlow 360Â° Air Purifier", sku: "GFA-C-AP360", qty: 40, unitPrice: 5600 }], total: 980000, status: "Confirmed",  installment: false, warrantyAddon: false, installation: "", notes: "" },
  { id: 3,  orderNumber: "ORD-28841", customerId: 1, customerName: "Metro Appliance Hub", date: "2026-09-09", items: [{ productId: 2, productName: "FreshWave 9kg Front-Load Washer", sku: "GFA-L-W9FL", qty: 14, unitPrice: 23400 }], total: 327600, status: "Pending",    installment: false, warrantyAddon: false, installation: "", notes: "Weekly replenishment." },
  { id: 4,  orderNumber: "ORD-28838", customerId: 2, customerName: "Southern Home Center",date: "2026-09-08", items: [{ productId: 1, productName: "ArcticPro 500L Refrigerator", sku: "GFA-K-R500", qty: 22, unitPrice: 38200 }, { productId: 8, productName: "IceCraft 650L Chest Freezer", sku: "GFA-K-CF650", qty: 10, unitPrice: 26000 }], total: 1100400, status: "Fulfilled",  installment: false, warrantyAddon: false, installation: "", notes: "" },
  { id: 5,  orderNumber: "ORD-28820", customerId: 4, customerName: "QuickShop Electronics",date: "2026-09-09",items: [{ productId: 6, productName: "BrewMaster 1500W Rapid Kettle", sku: "GFA-S-K1500", qty: 22, unitPrice: 1100 }], total: 24200, status: "Pending",   installment: false, warrantyAddon: false, installation: "", notes: "" },
  { id: 6,  orderNumber: "ORD-28811", customerId: 6, customerName: "NorthStar Home Depot",date: "2026-09-05", items: [{ productId: 1, productName: "ArcticPro 500L Refrigerator", sku: "GFA-K-R500", qty: 40, unitPrice: 38200 }, { productId: 3, productName: "ClearAir 24000 BTU Inverter AC", sku: "GFA-C-AC24", qty: 10, unitPrice: 34000 }], total: 1868000, status: "Paid",      installment: false, warrantyAddon: false, installation: "", notes: "" },
  { id: 7,  orderNumber: "ORD-28799", customerId: 3, customerName: "Visayas Retail Group", date: "2026-09-05", items: [{ productId: 3, productName: "ClearAir 24000 BTU Inverter AC", sku: "GFA-C-AC24", qty: 6, unitPrice: 37800 }], total: 226800, status: "Confirmed",  installment: false, warrantyAddon: true,  installation: "", notes: "Extended warranty added." },
  { id: 8,  orderNumber: "ORD-28780", customerId: 5, customerName: "Bright Living Stores", date: "2026-09-01", items: [{ productId: 5, productName: "SlimFlow 360Â° Air Purifier", sku: "GFA-C-AP360", qty: 5, unitPrice: 5600 }], total: 28000,  status: "Delivered",  installment: false, warrantyAddon: false, installation: "", notes: "" },
  { id: 9,  orderNumber: "ORD-28700", customerId: 2, customerName: "Southern Home Center",date: "2026-08-28", items: [{ productId: 2, productName: "FreshWave 9kg Front-Load Washer", sku: "GFA-L-W9FL", qty: 80, unitPrice: 21000 }], total: 1680000, status: "Paid",      installment: false, warrantyAddon: false, installation: "", notes: "" },
  { id: 10, orderNumber: "ORD-28680", customerId: 1, customerName: "Metro Appliance Hub", date: "2026-08-25", items: [{ productId: 1, productName: "ArcticPro 500L Refrigerator", sku: "GFA-K-R500", qty: 31, unitPrice: 42500 }], total: 1317500, status: "Paid",      installment: false, warrantyAddon: false, installation: "", notes: "" },
];

const YEARLY_PRODUCTS = [
  { productId: 1, productName: "ArcticPro 500L Refrigerator", sku: "GFA-K-R500", unitPrice: 42_500 },
  { productId: 2, productName: "FreshWave 9kg Front-Load Washer", sku: "GFA-L-W9FL", unitPrice: 23_400 },
  { productId: 3, productName: "ClearAir 24000 BTU Inverter AC", sku: "GFA-C-AC24", unitPrice: 37_800 },
  { productId: 5, productName: "SlimFlow 360Â° Air Purifier", sku: "GFA-C-AP360", unitPrice: 5_600 },
  { productId: 6, productName: "BrewMaster 1500W Rapid Kettle", sku: "GFA-S-K1500", unitPrice: 1_100 },
  { productId: 8, productName: "IceCraft 650L Chest Freezer", sku: "GFA-K-CF650", unitPrice: 26_000 },
] as const;

function buildYearOrders(year: 2024 | 2025 | 2026): SalesOrder[] {
  return Array.from({ length: 12 }, (_, month) => {
    const customer = CUSTOMERS[month % 6];
    const product = YEARLY_PRODUCTS[month % YEARLY_PRODUCTS.length];

    // Simulated historical sales growth for academic demonstration.
    const growth = year === 2024 ? 0.88 : year === 2026 ? 1.14 : 1;
    const priceFactor = year === 2024 ? 0.92 : year === 2025 ? 0.96 : 1;

    const seasonal = 1 + Math.sin((month / 12) * Math.PI * 2) * 0.18;
    const qty = Math.round((18 + month * 2) * growth * seasonal);
    const unitPrice = Math.round(product.unitPrice * priceFactor);
    const total = qty * unitPrice;

    const orderPrefix = year === 2026 ? 27_100 : year === 2025 ? 25_100 : 24_100;

    return {
      id: year * 100 + month,
      orderNumber: `ORD-${orderPrefix + month}`,
      customerId: customer.id,
      customerName: customer.name,
      date: `${year}-${String(month + 1).padStart(2, "0")}-${String(10 + (month % 12)).padStart(2, "0")}`,
      items: [{ ...product, qty, unitPrice }],
      total,
      status: "Paid" as const,
      installment: false,
      warrantyAddon: false,
      installation: "",
      notes: "Simulated historical transaction for academic demonstration.",
    };
  });
}

export const HISTORICAL_ORDERS: SalesOrder[] = [
  ...buildYearOrders(2024),
  ...buildYearOrders(2025),
  ...buildYearOrders(2026),
];

export const INITIAL_SERVICE: ServiceRequest[] = [
  { id: 1, reqNumber: "SR-1142", customerId: 3, customerName: "Visayas Retail Group",  product: "IceCraft 650L Chest Freezer",      sku: "GFA-K-CF650", issue: "Compressor making excessive noise after 8 months of use",      status: "Open",       date: "2026-09-05", tech: "Unassigned" },
  { id: 2, reqNumber: "SR-1141", customerId: 1, customerName: "Metro Appliance Hub",   product: "FreshWave 9kg Front-Load Washer",   sku: "GFA-L-W9FL",  issue: "PCB fault causing E4 error code on spin cycle",                 status: "Resolved",   date: "2026-08-20", tech: "James Park" },
  { id: 3, reqNumber: "SR-1140", customerId: 2, customerName: "Southern Home Center",  product: "ClearAir 24000 BTU Inverter AC",    sku: "GFA-C-AC24",  issue: "Compressor not cooling â€” suspected refrigerant leak",           status: "In Progress",date: "2026-09-01", tech: "James Park" },
  { id: 4, reqNumber: "SR-1139", customerId: 5, customerName: "Bright Living Stores",  product: "SlimFlow 360Â° Air Purifier",        sku: "GFA-C-AP360", issue: "PM2.5 sensor reading erroneously high; filter recently replaced", status: "In Progress",date: "2026-08-28", tech: "Maria Santos" },
  { id: 5, reqNumber: "SR-1138", customerId: 6, customerName: "NorthStar Home Depot",  product: "ArcticPro 500L Refrigerator",       sku: "GFA-K-R500",  issue: "Door seal damaged on delivery â€” cosmetic and functional issue",  status: "Resolved",   date: "2026-08-18", tech: "James Park" },
  { id: 6, reqNumber: "SR-1137", customerId: 4, customerName: "QuickShop Electronics", product: "BrewMaster 1500W Rapid Kettle",      sku: "GFA-S-K1500", issue: "Lid locking mechanism broken on 3 units from same batch",       status: "Resolved",   date: "2026-08-10", tech: "Maria Santos" },
  { id: 7, reqNumber: "SR-1136", customerId: 7, customerName: "Anna Reyes",            product: "ArcticPro 500L Refrigerator",       sku: "GFA-K-R500",  issue: "Temperature inconsistency reported in freezer compartment",      status: "Open",       date: "2026-09-08", tech: "Unassigned" },
];

