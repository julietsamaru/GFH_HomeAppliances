import { useEffect, useState } from "react";
import { color, font } from "./design-system/tokens";
import { formatNumber } from "./design-system/format";
import { Card, PageHeader, Badge } from "./design-system/primitives";
import { useSalesStore } from "./sales-store";
import { fetchProducts } from "./data/productsApi";
import type { Product } from "./data/products";

function localDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function Metric({
  label,
  value,
  description,
  accent,
}: {
  label: string;
  value: string | number;
  description: string;
  accent: string;
}) {
  return (
    <Card>
      <div style={{ borderLeft: `4px solid ${accent}`, paddingLeft: 14 }}>
        <div style={{ fontFamily: font.sans, fontSize: 12, color: color.gfa300 }}>
          {label}
        </div>
        <div style={{ fontFamily: font.serif, fontSize: 30, fontWeight: 700, color: color.gfa800, marginTop: 8 }}>
          {value}
        </div>
        <div style={{ fontFamily: font.sans, fontSize: 11, color: color.gfa300, marginTop: 5 }}>
          {description}
        </div>
      </div>
    </Card>
  );
}

export default function StaffDashboard({
  onOpenPOS,
}: {
  onOpenPOS: () => void;
}) {
  const { orders } = useSalesStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      const result = await fetchProducts();

      if (!active) return;

      if (result === null) {
        setError("Unable to retrieve products from Supabase.");
      } else {
        setProducts(result);
      }

      setLoading(false);
    }

    void loadProducts();

    return () => {
      active = false;
    };
  }, []);

  const activeProducts = products.filter((p) => p.status === "Active");
  const lowStock = activeProducts.filter(
    (p) => p.stockCount > 0 && p.stockCount <= 10,
  );
  const outOfStock = activeProducts.filter((p) => p.stockCount <= 0);

  const pendingOrders = orders.filter(
    (order) => order.status === "Pending",
  );

  const todayOrders = orders.filter((order) =>
    String(order.date).startsWith(localDate()),
  );

  const recentOrders = [...orders].slice(0, 5);

  return (
    <div>
      <PageHeader
        title="Staff Workspace"
        description="Daily operations and transaction monitoring"
      />

      <div style={{
        background: color.gfa800,
        borderRadius: 12,
        padding: 24,
        marginBottom: 20,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 18,
      }}>
        <div style={{ flex: "1 1 220px" }}>
          <div style={{ fontFamily: font.sans, fontSize: 11, fontWeight: 700, letterSpacing: 1.2, color: "#C7D9F2" }}>
            DAILY OPERATIONS
          </div>
          <h2 style={{ fontFamily: font.serif, fontSize: 25, color: "#FFFFFF", margin: "8px 0" }}>
            Ready to serve customers?
          </h2>
          <p style={{ fontFamily: font.sans, fontSize: 13, lineHeight: 1.6, color: "#E0EAF7", margin: 0 }}>
            Process walk-in purchases, check product availability, and monitor order activity.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenPOS}
          style={{
            background: "#FFFFFF",
            color: color.gfa800,
            border: "none",
            borderRadius: 8,
            padding: "14px 22px",
            fontFamily: font.sans,
            fontSize: 13,
            fontWeight: 700,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          Open Point of Sale ?
        </button>
      </div>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
        gap: 14,
        marginBottom: 20,
      }}>
        <Metric
          label="Today's Orders"
          value={formatNumber(todayOrders.length)}
          description="Records dated today"
          accent={color.gfa500}
        />
        <Metric
          label="Pending Orders"
          value={formatNumber(pendingOrders.length)}
          description="Orders awaiting processing"
          accent="#D58B25"
        />
        <Metric
          label="Available Products"
          value={loading ? "ï¿½" : formatNumber(activeProducts.length)}
          description="Active product listings"
          accent="#23865B"
        />
        <Metric
          label="Low Stock Items"
          value={loading ? "ï¿½" : formatNumber(lowStock.length + outOfStock.length)}
          description="Products needing stock attention"
          accent="#C94B4B"
        />
      </div>

      {error && (
        <Card>
          <Badge label="Data loading error" tone="red" />
          <p style={{ fontFamily: font.sans, fontSize: 13, color: color.gfa800 }}>
            {error}
          </p>
        </Card>
      )}

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
        gap: 16,
        marginBottom: 20,
      }}>
        <Card>
          <h3 style={{ fontFamily: font.serif, fontSize: 18, color: color.gfa800, margin: "0 0 14px" }}>
            Order Queue
          </h3>
          <div style={{ fontFamily: font.serif, fontSize: 34, fontWeight: 700, color: color.gfa800 }}>
            {pendingOrders.length}
          </div>
          <p style={{ fontFamily: font.sans, fontSize: 12, lineHeight: 1.6, color: color.gfa300 }}>
            Pending orders currently listed in the sales system. Records may include historical activity.
          </p>
          <button
            type="button"
            onClick={onOpenPOS}
            style={{
              background: "transparent",
              border: `1px solid ${color.gfa200}`,
              borderRadius: 7,
              color: color.gfa800,
              padding: "9px 13px",
              fontFamily: font.sans,
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Go to POS
          </button>
        </Card>

        <Card>
          <h3 style={{ fontFamily: font.serif, fontSize: 18, color: color.gfa800, margin: "0 0 14px" }}>
            Stock Attention
          </h3>
          {loading ? (
            <p style={{ fontFamily: font.sans, fontSize: 12, color: color.gfa300 }}>
              Loading stock information...
            </p>
          ) : (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "11px 0", borderBottom: `1px solid ${color.gfa100}` }}>
                <span style={{ fontFamily: font.sans, fontSize: 13, color: color.gfa800 }}>Low stock (1ï¿½10)</span>
                <Badge label={String(lowStock.length)} tone="amber" />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "11px 0" }}>
                <span style={{ fontFamily: font.sans, fontSize: 13, color: color.gfa800 }}>Out of stock</span>
                <Badge label={String(outOfStock.length)} tone="red" />
              </div>
            </>
          )}
          <p style={{ fontFamily: font.sans, fontSize: 11, color: color.gfa300, marginBottom: 0 }}>
            Check availability before processing a sale.
          </p>
        </Card>
      </div>

      <Card>
        <h3 style={{ fontFamily: font.serif, fontSize: 18, color: color.gfa800, margin: "0 0 14px" }}>
          Recent Order Activity
        </h3>

        {recentOrders.length === 0 ? (
          <p style={{ fontFamily: font.sans, fontSize: 13, color: color.gfa300 }}>
            No order records available.
          </p>
        ) : (
          recentOrders.map((order) => (
            <div
              key={order.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                padding: "12px 0",
                borderBottom: `1px solid ${color.gfa50}`,
              }}
            >
              <div>
                <div style={{ fontFamily: font.sans, fontSize: 13, fontWeight: 600, color: color.gfa800 }}>
                  {order.orderNumber}
                </div>
                <div style={{ fontFamily: font.sans, fontSize: 11, color: color.gfa300 }}>
                  {order.customerName} ï¿½ {order.date}
                </div>
              </div>
              <Badge
                label={order.status}
                tone={
                  order.status === "Cancelled"
                    ? "red"
                    : order.status === "Paid" || order.status === "Delivered"
                    ? "green"
                    : "amber"
                }
              />
            </div>
          ))
        )}
      </Card>
    </div>
  );
}

