
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "./lib/supabase";
import {
  readOnlineOrders,
  updateOnlineOrderStatus,
  type OnlineOrderStatus,
} from "../../../src/integration";
import {
  HISTORICAL_ORDERS,
  INITIAL_ORDERS,
  type SalesOrder,
  type OrderStatus,
} from "./data/sales";

type SalesStore = {
  orders: SalesOrder[];
  addOrder: (order: SalesOrder) => void;
  updateOrderStatus: (id: number, status: OrderStatus) => void;
};

type DatabaseSale = {
  id: number;
  sale_number: string;
  channel: string;
  customer_id: string | null;
  customer_name: string;
  payment_method: string;
  payment_status: string;
  total: number | string;
  created_at: string;
};

type DatabaseSaleItem = {
  id: number;
  sale_id: number;
  product_id: number;
  product_name: string;
  sku: string;
  quantity: number;
  unit_price: number | string;
  line_total: number | string;
};

type DatabaseOnlineOrder = {
  id: number;
  order_number: string;
  customer_id: string;
  sale_id: number | null;
  status: string;
  payment_method: string;
  payment_status: string;
  shipping_address: string | null;
  delivery_location_name: string | null;
  delivery_fee: number | string | null;
  notes: string | null;
  created_at: string;
};

type DatabaseOrderItem = {
  id: number;
  order_id: number;
  product_id: number;
  product_name: string;
  sku: string;
  quantity: number;
  unit_price: number | string;
  line_total: number | string;
};

type CustomerProfile = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
};

const SalesStoreContext = createContext<SalesStore | null>(null);

function onlineStatus(status: OnlineOrderStatus): OrderStatus {
  if (status === "Cancelled") return "Cancelled";
  if (status === "Order placed") return "Pending";
  if (status === "Confirmed") return "Confirmed";
  if (status === "Delivered") return "Delivered";
  return "Fulfilled";
}

function customerOrderStatus(status: OrderStatus): OnlineOrderStatus {
  if (status === "Cancelled") return "Cancelled";
  if (status === "Pending") return "Order placed";
  if (status === "Confirmed") return "Confirmed";
  if (status === "Delivered" || status === "Paid") return "Delivered";
  return "Packed";
}

function numericId(value: string): number {
  return [...value].reduce(
    (hash, char) => ((hash * 31 + char.charCodeAt(0)) | 0),
    0,
  ) + 1_000_000_000;
}

function onlineSalesOrders(): SalesOrder[] {
  return readOnlineOrders().map((order) => ({
    id: numericId(order.id),
    orderNumber: order.orderNumber,
    customerId: numericId(order.customerEmail),
    customerName: order.customerName,
    date: order.createdAt.slice(0, 10),
    items: order.lines.map((line) => ({
      productId: line.productId,
      productName: line.name,
      sku: line.sku,
      qty: line.quantity,
      unitPrice: line.unitPrice,
    })),
    total: order.total,
    status: onlineStatus(order.status),
    installment: false,
    warrantyAddon: false,
    installation: "",
    notes: `Online shop · ${order.paymentMethod} · ${order.customerEmail} · ${order.phone} · ${order.address}`,
  }));
}

function databaseSalesOrders(
  sales: DatabaseSale[],
  items: DatabaseSaleItem[],
): SalesOrder[] {
  return sales.map((sale) => {
    const saleItems = items.filter((item) => item.sale_id === sale.id);

    const status: OrderStatus =
      sale.payment_status === "Paid"
        ? "Paid"
        : sale.payment_status === "Refunded"
          ? "Cancelled"
          : "Pending";

    return {
      id: Number(sale.id),
      orderNumber: sale.sale_number,
      customerId: sale.customer_id ? numericId(sale.customer_id) : 0,
      customerName: sale.customer_name || "Walk-in Customer",
      date: sale.created_at.slice(0, 10),
      items: saleItems.map((item) => ({
        productId: Number(item.product_id),
        productName: item.product_name,
        sku: item.sku,
        qty: Number(item.quantity),
        unitPrice: Number(item.unit_price),
      })),
      total: Number(sale.total),
      status,
      installment: false,
      warrantyAddon: false,
      installation: "",
      notes: `${sale.channel} · ${sale.payment_method} · ${sale.payment_status}`,
    };
  });
}

function databaseOnlineSalesOrders(
  orders: DatabaseOnlineOrder[],
  items: DatabaseOrderItem[],
  profiles: CustomerProfile[],
): SalesOrder[] {
  const profileMap = new Map(profiles.map((profile) => [profile.id, profile]));

  return orders.map((order) => {
    const profile = profileMap.get(order.customer_id);
    const orderItems = items.filter((item) => item.order_id === order.id);

    let status: OrderStatus;

    switch (order.status) {
      case "Cancelled":
        status = "Cancelled";
        break;
      case "Completed":
        status = "Paid";
        break;
      case "Confirmed":
        status = "Confirmed";
        break;
      case "Processing":
        status = "Fulfilled";
        break;
      case "Ready for Pickup":
      case "Shipped":
        status = "Delivered";
        break;
      default:
        status = "Pending";
    }

    const extraNotes = [
      "Online customer order",
      order.payment_method,
      order.notes,
      profile?.email,
      profile?.phone,
    ].filter(Boolean);

    return {
      id: numericId(`database-order-${order.id}`),
      orderNumber: order.order_number,
      customerId: numericId(order.customer_id),
      customerName: profile?.full_name || profile?.email || "Online Customer",
      date: order.created_at.slice(0, 10),
      items: orderItems.map((item) => ({
        productId: Number(item.product_id),
        productName: item.product_name,
        sku: item.sku,
        qty: Number(item.quantity),
        unitPrice: Number(item.unit_price),
      })),
      total:
        orderItems.reduce(
          (sum, item) => sum + Number(item.line_total),
          0,
        ) + Number(order.delivery_fee ?? 0),
      deliveryFee: Number(order.delivery_fee ?? 0),
      deliveryLocationName: order.delivery_location_name ?? "",
      deliveryAddress: order.shipping_address ?? "",
      status,
      installment: false,
      warrantyAddon: false,
      installation: "",
      notes: extraNotes.join(" · "),
    };
  });
}

function mergeOrders(...groups: SalesOrder[][]): SalesOrder[] {
  const unique = new Map<string, SalesOrder>();

  for (const group of groups) {
    for (const order of group) {
      unique.set(order.orderNumber, order);
    }
  }

  return [...unique.values()].sort(
    (a, b) => b.date.localeCompare(a.date) || b.id - a.id,
  );
}

export function SalesStoreProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState<SalesOrder[]>(() =>
    mergeOrders(
      onlineSalesOrders(),
      [...INITIAL_ORDERS, ...HISTORICAL_ORDERS],
    ),
  );

  useEffect(() => {
    let active = true;

    async function refreshSales() {
      const { data: salesData, error: salesError } = await supabase
        .from("sales")
        .select(
          "id, sale_number, channel, customer_id, customer_name, payment_method, payment_status, total, created_at",
        )
        .order("created_at", { ascending: false });

      if (salesError) {
        console.error("Unable to load saved sales:", salesError.message);
        return;
      }

      const sales = (salesData ?? []) as DatabaseSale[];
      let databaseSales: SalesOrder[] = [];

      if (sales.length > 0) {
        const saleIds = sales.map((sale) => sale.id);

        const { data: itemsData, error: itemsError } = await supabase
          .from("sale_items")
          .select(
            "id, sale_id, product_id, product_name, sku, quantity, unit_price, line_total",
          )
          .in("sale_id", saleIds);

        if (itemsError) {
          console.error("Unable to load sale items:", itemsError.message);
          return;
        }

        databaseSales = databaseSalesOrders(
          sales,
          (itemsData ?? []) as DatabaseSaleItem[],
        );
      }

      const { data: ordersData, error: ordersError } = await supabase
        .from("orders")
        .select(
          "id, order_number, customer_id, sale_id, status, payment_method, payment_status, shipping_address, delivery_location_name, delivery_fee, notes, created_at",
        )
        .order("created_at", { ascending: false });

      if (ordersError) {
        console.error("Unable to load online orders:", ordersError.message);
        return;
      }

      const onlineOrders = (ordersData ?? []) as DatabaseOnlineOrder[];
      let databaseOnlineOrders: SalesOrder[] = [];

      if (onlineOrders.length > 0) {
        const orderIds = onlineOrders.map((order) => order.id);
        const customerIds = [...new Set(onlineOrders.map((order) => order.customer_id))];

        const { data: orderItemsData, error: orderItemsError } = await supabase
          .from("order_items")
          .select(
            "id, order_id, product_id, product_name, sku, quantity, unit_price, line_total",
          )
          .in("order_id", orderIds);

        if (orderItemsError) {
          console.error("Unable to load online order items:", orderItemsError.message);
          return;
        }

        const { data: profilesData, error: profilesError } = await supabase
          .from("profiles")
          .select("id, full_name, email, phone")
          .in("id", customerIds);

        if (profilesError) {
          console.error("Unable to load customer profiles:", profilesError.message);
        }

        databaseOnlineOrders = databaseOnlineSalesOrders(
          onlineOrders,
          (orderItemsData ?? []) as DatabaseOrderItem[],
          (profilesData ?? []) as CustomerProfile[],
        );
      }

      if (!active) return;

      setOrders((current) =>
        mergeOrders(
          onlineSalesOrders(),
          databaseSales,
          databaseOnlineOrders,
          currentNonDatabaseOrders(current),
        ),
      );
    }

    function currentNonDatabaseOrders(current: SalesOrder[]) {
      return current.filter(
        (order) =>
          !order.orderNumber.startsWith("WEB-") &&
          !order.orderNumber.startsWith("POS-"),
      );
    }

    void refreshSales();

    const sync = () => {
      void refreshSales();
    };

    window.addEventListener("focus", sync);
    const timer = window.setInterval(sync, 10000);

    return () => {
      active = false;
      window.removeEventListener("focus", sync);
      window.clearInterval(timer);
    };
  }, []);

  async function updateOrderStatus(id: number, status: OrderStatus) {
    const order = orders.find((item) => item.id === id);
    if (!order) return;

    if (order.orderNumber.startsWith("WEB-")) {
      const { data: databaseOrder, error: lookupError } = await supabase
        .from("orders")
        .select("id, status, payment_method")
        .eq("order_number", order.orderNumber)
        .maybeSingle();

      if (lookupError) {
        throw new Error(lookupError.message);
      }

      if (databaseOrder) {
        let result;

        if (status === "Cancelled") {
          result = await supabase.rpc("cancel_online_order", {
            p_order_id: databaseOrder.id,
          });
        } else {
          let newDatabaseStatus: string;

          if (status === "Confirmed") {
            newDatabaseStatus = "Confirmed";
          } else if (status === "Fulfilled") {
            newDatabaseStatus = "Processing";
          } else if (status === "Delivered") {
            newDatabaseStatus =
              databaseOrder.payment_method === "Cash on Pickup"
                ? "Ready for Pickup"
                : "Shipped";
          } else if (status === "Paid") {
            newDatabaseStatus = "Completed";
          } else {
            throw new Error("That status change is not supported for online orders.");
          }

          result = await supabase.rpc("update_online_order_status", {
            p_order_id: databaseOrder.id,
            p_new_status: newDatabaseStatus,
          });
        }

        if (result.error) {
          throw new Error(result.error.message);
        }

        if (result.data && result.data.success === false) {
          throw new Error(result.data.message || "The online order could not be updated.");
        }
      } else {
        updateOnlineOrderStatus(
          order.orderNumber,
          customerOrderStatus(status),
        );
      }
    }

    setOrders((current) =>
      current.map((item) =>
        item.id === id ? { ...item, status } : item,
      ),
    );
  }

  return (
    <SalesStoreContext.Provider
      value={{
        orders,
        addOrder: (order) =>
          setOrders((current) => mergeOrders([order], current)),
        updateOrderStatus,
      }}
    >
      {children}
    </SalesStoreContext.Provider>
  );
}

export function useSalesStore() {
  const store = useContext(SalesStoreContext);

  if (!store) {
    throw new Error("useSalesStore must be used inside SalesStoreProvider");
  }

  return store;
}
