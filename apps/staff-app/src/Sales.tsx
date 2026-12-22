import { useMemo, useState, type ReactNode } from "react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { color, font, radius, shadow, chartTheme, type StatusTone } from "./design-system/tokens";
import { formatCurrency, formatNumber, formatDate, formatDateTime, formatCurrencyCompact } from "./design-system/format";
import { Card, CardHeader, KPICard, PageHeader, Badge, Button, Tabs, Tag, StatusPipeline, SegmentedControl, InfoTooltip, EmptyState, ExportButton } from "./design-system/primitives";
import { Table, type Column, SearchInput, FilterBar } from "./design-system/table";
import { Modal, Drawer } from "./design-system/overlay";
import { Select, NumberInput, DateInput, Textarea, TextInput, Checkbox, Label } from "./design-system/inputs";
import { IconPlus, IconTrash, IconCheck, IconWarning, IconSales, IconMoney, IconNetwork } from "./design-system/icons";
import { Avatar } from "./design-system/account";
import { useToast } from "./design-system/toast";
import { ORDER_STEPS, orderStatusTone } from "./design-system/status";
import { PRODUCTS } from "./data/products";
import { CUSTOMERS, INITIAL_SERVICE, type Customer, type CustomerType, type Segment, type SalesOrder, type OrderLine, type OrderStatus, type ServiceRequest, type SRStatus } from "./data/sales";
import { useSalesStore } from "./sales-store";

// ─── Constants & derived values (selector layer) ─────────────────────────

const TYPES: CustomerType[] = ["Retail Buyer", "Dealer", "Distributor", "Direct Consumer"];
const SEGMENTS: Segment[] = ["VIP", "High Value", "Standard", "New", "At Risk"];
const SR_STATUSES: SRStatus[] = ["Open", "In Progress", "Resolved"];

// Sellable catalogue comes straight from the Products module — one source of truth.
const CATALOGUE = PRODUCTS.filter((p) => p.status === "Active");

const orderTotal = (o: SalesOrder) => o.items.reduce((s, l) => s + l.qty * l.unitPrice, 0) + (o.deliveryFee ?? 0);
const orderUnits = (o: SalesOrder) => o.items.reduce((s, l) => s + l.qty, 0);
const num = (n: number) => (Number.isFinite(n) ? n : 0);
const stamp = (s: string) => formatDateTime(s.replace(" ", "T"));

function tierPrice(type: CustomerType, p: (typeof CATALOGUE)[number]): number {
  if (type === "Dealer") return p.priceTiers[0]?.price || p.retailPrice;
  if (type === "Distributor") return p.priceTiers[1]?.price || p.retailPrice;
  return p.retailPrice;
}

function segmentTone(s: Segment): StatusTone {
  return s === "At Risk" ? "red" : "neutral";
}

function srTone(s: SRStatus): StatusTone {
  if (s === "Open") return "red";
  if (s === "In Progress") return "amber";
  return "green";
}

const RAMP = [color.gfa800, color.gfa500, color.gfa300, color.gfa200, color.gfa100];

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ background: color.gfa50, borderRadius: 8, padding: "12px 14px", border: `1px solid ${color.gfa100}` }}>
      <div style={{ fontFamily: font.serif, fontSize: 17, fontWeight: 700, color: color.gfa800, lineHeight: 1.1 }}>{value}</div>
      <div style={{ fontFamily: font.sans, fontSize: 11, color: color.gfa300, marginTop: 3 }}>{label}</div>
    </div>
  );
}

function AddOnTags({ o }: { o: SalesOrder }) {
  if (!o.installment && !o.warrantyAddon && !o.installation) return <span style={{ color: color.gfa200 }}>—</span>;
  return (
    <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
      {o.installment && <Tag label="Installment" />}
      {o.warrantyAddon && <Tag label="Warranty+" />}
      {o.installation && <Tag label="Install svc" />}
    </div>
  );
}

// ─── Customer card ───────────────────────────────────────────────────────

function CustomerCard({ customer, onClick }: { customer: Customer; onClick: () => void }) {
  const [hover, setHover] = useState(false);
  const initials = customer.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{ background: color.white, borderRadius: radius.card, border: `1.5px solid ${hover ? color.gfa300 : color.gfa100}`, boxShadow: shadow.rest, cursor: "pointer", padding: "18px 20px", transition: "border-color 150ms ease" }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 12 }}>
        <Avatar initials={initials} size={40} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3 style={{ fontFamily: font.serif, fontSize: 15, fontWeight: 600, color: color.gfa800, margin: "0 0 5px" }}>{customer.name}</h3>
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <Tag label={customer.type} />
            <Badge label={customer.segment} tone={segmentTone(customer.segment)} />
          </div>
        </div>
      </div>
      <div style={{ fontFamily: font.sans, fontSize: 12, color: color.gfa300, marginBottom: 12 }}>
        {customer.contactPerson} · {customer.creditTerms}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <div style={{ background: color.gfa50, borderRadius: 6, padding: "7px 10px" }}>
          <div style={{ fontFamily: font.sans, fontSize: 10.5, color: color.gfa300 }}>Lifetime value</div>
          <div style={{ fontFamily: font.serif, fontSize: 14.5, fontWeight: 700, color: color.gfa800 }}>{formatCurrencyCompact(customer.lifetimeValue)}</div>
        </div>
        <div style={{ background: color.gfa50, borderRadius: 6, padding: "7px 10px" }}>
          <div style={{ fontFamily: font.sans, fontSize: 10.5, color: color.gfa300 }}>Orders</div>
          <div style={{ fontFamily: font.serif, fontSize: 14.5, fontWeight: 700, color: color.gfa800 }}>{customer.totalOrders}</div>
        </div>
      </div>
    </div>
  );
}

// ─── Customer profile drawer (Orders / Service Requests / Activity) ────────

type CustTab = "orders" | "service" | "activity";

function CustomerDrawer({ customer, orders, serviceReqs, onClose, onCreateOrder, onAddNote }: { customer: Customer; orders: SalesOrder[]; serviceReqs: ServiceRequest[]; onClose: () => void; onCreateOrder: () => void; onAddNote: (id: number, text: string) => void }) {
  const [tab, setTab] = useState<CustTab>("orders");
  const [note, setNote] = useState("");
  const custOrders = orders.filter((o) => o.customerId === customer.id);
  const custSR = serviceReqs.filter((s) => s.customerId === customer.id);
  const dot: Record<string, string> = { order: color.gfa500, note: color.gfa300, warranty: color.statusRed };

  return (
    <Drawer title={customer.name} subtitle={`${customer.contactPerson} · ${customer.email} · ${customer.phone}`} onClose={onClose} width={520}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <Tag label={customer.type} />
          <Badge label={customer.segment} tone={segmentTone(customer.segment)} />
          <span style={{ fontFamily: font.sans, fontSize: 12, color: color.gfa300 }}>{customer.creditTerms}</span>
        </div>
        <Button size="small" icon={<IconPlus size={13} />} onClick={onCreateOrder}>New Order</Button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 18 }}>
        <StatBox label="Total orders" value={String(customer.totalOrders)} />
        <StatBox label="Lifetime value" value={formatCurrencyCompact(customer.lifetimeValue)} />
        <StatBox label="Avg order size" value={formatCurrencyCompact(customer.avgOrderSize)} />
      </div>

      <Tabs
        tabs={[
          { id: "orders", label: "Order History", count: custOrders.length },
          { id: "service", label: "Service Requests", count: custSR.length },
          { id: "activity", label: "Activity & Notes" },
        ]}
        active={tab}
        onChange={setTab}
      />

      <div style={{ marginTop: 16 }}>
        {tab === "orders" &&
          (custOrders.length === 0 ? (
            <EmptyState message="No orders on record." />
          ) : (
            custOrders.map((o) => (
              <div key={o.id} style={{ background: color.gfa50, borderRadius: 8, padding: "12px 14px", marginBottom: 10, border: `1px solid ${color.gfa100}` }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 6 }}>
                  <div>
                    <div style={{ fontFamily: font.sans, fontSize: 13.5, fontWeight: 600, color: color.gfa800 }}>{o.orderNumber}</div>
                    <div style={{ fontFamily: font.sans, fontSize: 11.5, color: color.gfa300 }}>
                      {formatDate(o.date)} · {formatNumber(orderUnits(o))} units
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontFamily: font.serif, fontSize: 15, fontWeight: 700, color: color.gfa800 }}>{formatCurrency(orderTotal(o))}</span>
                    <Badge label={o.status} tone={orderStatusTone(o.status)} />
                  </div>
                </div>
                {o.items.map((l, i) => (
                  <div key={i} style={{ fontFamily: font.sans, fontSize: 12, color: color.gfa300, marginTop: 3 }}>
                    {l.qty}× {l.productName} @ {formatCurrency(l.unitPrice)}
                  </div>
                ))}
                {(o.installment || o.warrantyAddon || o.installation) && (
                  <div style={{ marginTop: 8 }}>
                    <AddOnTags o={o} />
                  </div>
                )}
              </div>
            ))
          ))}

        {tab === "service" &&
          (custSR.length === 0 ? (
            <EmptyState message="No service requests." />
          ) : (
            custSR.map((sr) => (
              <div key={sr.id} style={{ background: color.gfa50, borderRadius: 8, padding: "12px 14px", marginBottom: 10, border: `1px solid ${color.gfa100}` }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ fontFamily: font.sans, fontSize: 13, fontWeight: 600, color: color.gfa800 }}>{sr.reqNumber}</span>
                  <Badge label={sr.status} tone={srTone(sr.status)} />
                </div>
                <div style={{ fontFamily: font.sans, fontSize: 12.5, fontWeight: 500, color: color.gfa800, marginBottom: 3 }}>{sr.product}</div>
                <div style={{ fontFamily: font.sans, fontSize: 12, color: color.ink, lineHeight: 1.5 }}>{sr.issue}</div>
                <div style={{ fontFamily: font.sans, fontSize: 11, color: color.gfa300, marginTop: 6 }}>
                  {formatDate(sr.date)} · Technician: {sr.tech}
                </div>
              </div>
            ))
          ))}

        {tab === "activity" && (
          <div>
            <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
              <div style={{ flex: 1 }}>
                <TextInput value={note} onChange={setNote} placeholder="Add a note to this account…" />
              </div>
              <Button
                disabled={!note.trim()}
                onClick={() => {
                  onAddNote(customer.id, note.trim());
                  setNote("");
                }}
              >
                Add note
              </Button>
            </div>
            <div style={{ position: "relative", paddingLeft: 20 }}>
              <div style={{ position: "absolute", left: 7, top: 8, bottom: 8, width: 1, background: color.gfa100 }} />
              {customer.activity.map((a, i) => (
                <div key={a.id} style={{ position: "relative", marginBottom: i < customer.activity.length - 1 ? 16 : 0 }}>
                  <div style={{ position: "absolute", left: -16, top: 3, width: 10, height: 10, borderRadius: "50%", background: dot[a.type] ?? color.gfa300, border: `2px solid ${color.white}`, boxShadow: `0 0 0 1px ${dot[a.type] ?? color.gfa300}` }} />
                  <div style={{ background: color.gfa50, borderRadius: 8, padding: "10px 12px", border: `1px solid ${color.gfa100}` }}>
                    <p style={{ fontFamily: font.sans, fontSize: 12.5, color: color.gfa800, lineHeight: 1.5, margin: 0 }}>{a.text}</p>
                    <div style={{ fontFamily: font.sans, fontSize: 11, color: color.gfa300, marginTop: 5 }}>
                      {a.user} · {stamp(a.date)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {customer.notes && (
              <div style={{ marginTop: 18, background: color.statusAmberBg, borderRadius: 8, padding: "10px 12px", border: "1px solid #FDE68A" }}>
                <div style={{ fontFamily: font.sans, fontSize: 11.5, fontWeight: 600, color: color.statusAmber, marginBottom: 4 }}>Account note</div>
                <p style={{ fontFamily: font.sans, fontSize: 12.5, color: "#744210", lineHeight: 1.6, margin: 0 }}>{customer.notes}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </Drawer>
  );
}

// ─── Order detail drawer ────────────────────────────────────────────────

function OrderDrawer({ order, onClose, onAdvance }: { order: SalesOrder; onClose: () => void; onAdvance: (id: number, s: OrderStatus) => void }) {
  const stepIndex = ORDER_STEPS.indexOf(order.status);
  const next = stepIndex >= 0 ? ORDER_STEPS[stepIndex + 1] : undefined;
  return (
    <Drawer title={order.orderNumber} subtitle={`${order.customerName} · ${formatDate(order.date)}`} onClose={onClose} width={480}>
      <div style={{ marginBottom: 20 }}>
        {order.status === "Cancelled" ? <Badge label="Cancelled" tone="red" /> : <StatusPipeline steps={ORDER_STEPS} current={order.status} />}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
        <StatBox label="Order total" value={formatCurrency(orderTotal(order))} />
        <StatBox label={`${order.items.length} product${order.items.length > 1 ? "s" : ""}`} value={`${formatNumber(orderUnits(order))} units`} />
      </div>
      {(order.deliveryLocationName || order.deliveryAddress) && (
        <div style={{ background: color.gfa50, border: `1px solid ${color.gfa100}`, borderRadius: 8, padding: "12px 14px", marginBottom: 14 }}>
          <div style={{ fontFamily: font.sans, fontSize: 12, fontWeight: 700, color: color.gfa800, marginBottom: 6 }}>Delivery information</div>
          {order.deliveryLocationName && (
            <div style={{ fontFamily: font.sans, fontSize: 12.5, color: color.gfa800, marginBottom: 4 }}>
              <span style={{ color: color.gfa300 }}>Delivery location: </span>{order.deliveryLocationName}
            </div>
          )}
          {order.deliveryAddress && (
            <div style={{ fontFamily: font.sans, fontSize: 12.5, color: color.gfa800 }}>
              <span style={{ color: color.gfa300 }}>Shipping address: </span>{order.deliveryAddress}
            </div>
          )}
        </div>
      )}
      <div style={{ border: `1px solid ${color.gfa100}`, borderRadius: 10, overflow: "hidden", marginBottom: 14 }}>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", background: color.gfa50, padding: "8px 14px", borderBottom: `1px solid ${color.gfa100}` }}>
          {["Product", "Qty", "Unit price", "Subtotal"].map((h) => (
            <div key={h} style={{ fontFamily: font.sans, fontSize: 11, fontWeight: 600, color: color.gfa300, textTransform: "uppercase", letterSpacing: 0.4 }}>{h}</div>
          ))}
        </div>
        {order.items.map((l, i) => (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", padding: "10px 14px", borderBottom: i < order.items.length - 1 ? `1px solid ${color.gfa50}` : "none", alignItems: "center" }}>
            <div>
              <div style={{ fontFamily: font.sans, fontSize: 12.5, color: color.gfa800, fontWeight: 500 }}>{l.productName}</div>
              <div style={{ fontFamily: font.sans, fontSize: 10.5, color: color.gfa300 }}>{l.sku}</div>
            </div>
            <div style={{ fontFamily: font.sans, fontSize: 12.5 }}>{l.qty}</div>
            <div style={{ fontFamily: font.sans, fontSize: 12.5 }}>{formatCurrency(l.unitPrice)}</div>
            <div style={{ fontFamily: font.serif, fontSize: 14, fontWeight: 700, color: color.gfa800 }}>{formatCurrency(l.qty * l.unitPrice)}</div>
          </div>
        ))}
        <div style={{ padding: "10px 14px", background: color.gfa50, borderTop: `1px solid ${color.gfa100}` }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontFamily: font.sans, fontSize: 12.5, marginBottom: 6 }}>
            <span style={{ color: color.gfa300 }}>Product subtotal</span>
            <span>{formatCurrency(order.items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0))}</span>
          </div>
          {(order.deliveryFee ?? 0) > 0 && (
            <div style={{ display: "flex", justifyContent: "space-between", fontFamily: font.sans, fontSize: 12.5, marginBottom: 6 }}>
              <span style={{ color: color.gfa300 }}>Delivery fee</span>
              <span>{formatCurrency(order.deliveryFee ?? 0)}</span>
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 8, borderTop: `1px solid ${color.gfa100}` }}>
            <span style={{ fontFamily: font.sans, fontSize: 12, fontWeight: 700, color: color.gfa800 }}>Grand total</span>
            <span style={{ fontFamily: font.serif, fontSize: 18, fontWeight: 700, color: color.gfa800 }}>{formatCurrency(orderTotal(order))}</span>
          </div>
        </div>
      </div>
      {(order.installment || order.warrantyAddon || order.installation) && (
        <div style={{ background: color.gfa50, borderRadius: 8, padding: "12px 14px", marginBottom: 12, border: `1px solid ${color.gfa100}` }}>
          <div style={{ fontFamily: font.sans, fontSize: 12, fontWeight: 600, color: color.gfa800, marginBottom: 8 }}>Add-ons</div>
          {order.installment && <div style={{ fontFamily: font.sans, fontSize: 12.5, marginBottom: 4 }}>✓ Installment / financing</div>}
          {order.warrantyAddon && <div style={{ fontFamily: font.sans, fontSize: 12.5, marginBottom: 4 }}>✓ Extended warranty</div>}
          {order.installation && <div style={{ fontFamily: font.sans, fontSize: 12.5 }}>✓ Installation scheduled {formatDate(order.installation)}</div>}
        </div>
      )}
      {order.notes && <div style={{ background: color.statusAmberBg, borderRadius: 8, padding: "10px 14px", border: "1px solid #FDE68A", fontFamily: font.sans, fontSize: 12.5, color: "#744210", marginBottom: 12 }}>{order.notes}</div>}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: 14, borderTop: `1px solid ${color.gfa100}` }}>
        <span style={{ fontFamily: font.sans, fontSize: 12, color: color.gfa300 }}>Status: {order.status}</span>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {order.status !== "Paid" && order.status !== "Cancelled" && <Button variant="secondary" onClick={() => onAdvance(order.id, "Cancelled")}>Cancel order</Button>}
          {next ? <Button icon={<IconCheck size={13} />} onClick={() => onAdvance(order.id, next)}>Mark as {next}</Button> : <span style={{ fontFamily: font.sans, fontSize: 12, fontWeight: 600, color: color.gfa300 }}>{order.status === "Cancelled" ? "Order cancelled" : "Order complete"}</span>}
        </div>
      </div>
    </Drawer>
  );
}

// ─── Create order modal ─────────────────────────────────────────────────

type Line = { productId: number; qty: number; price: number | null };

function OrderModal({ initialCustomerId, customers, nextNumber, onClose, onSave }: { initialCustomerId?: number; customers: Customer[]; nextNumber: string; onClose: () => void; onSave: (o: SalesOrder) => void }) {
  const [customerId, setCustomerId] = useState<number>(initialCustomerId ?? customers[0].id);
  const [lines, setLines] = useState<Line[]>([{ productId: 0, qty: 1, price: null }]);
  const [installment, setInstallment] = useState(false);
  const [warranty, setWarranty] = useState(false);
  const [installDate, setInstallDate] = useState("");
  const [notes, setNotes] = useState("");
  const [showErrors, setShowErrors] = useState(false);

  const customer = customers.find((c) => c.id === customerId) ?? customers[0];
  const priceOf = (l: Line) => {
    if (l.price !== null) return num(l.price);
    const p = CATALOGUE.find((x) => x.id === l.productId);
    return p ? tierPrice(customer.type, p) : 0;
  };
  const valid = lines.filter((l) => l.productId > 0 && num(l.qty) > 0);
  const total = valid.reduce((s, l) => s + num(l.qty) * priceOf(l), 0);
  const units = valid.reduce((s, l) => s + num(l.qty), 0);
  const overCredit = customer.creditLimit > 0 && total > customer.creditLimit;
  const error = valid.length === 0 ? "Add at least one product with a quantity" : "";

  function setLine(i: number, patch: Partial<Line>) {
    setLines((ls) => ls.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  }

  function save() {
    setShowErrors(true);
    if (error) return;
    const items: OrderLine[] = valid.map((l) => {
      const p = CATALOGUE.find((x) => x.id === l.productId)!;
      return { productId: p.id, productName: p.name, sku: p.sku, qty: num(l.qty), unitPrice: priceOf(l) };
    });
    onSave({ id: Date.now(), orderNumber: nextNumber, customerId, customerName: customer.name, date: new Date().toISOString().slice(0, 10), items, total, status: "Pending", installment, warrantyAddon: warranty, installation: installDate, notes });
  }

  return (
    <Modal
      title={`Create Sales Order · ${nextNumber}`}
      onClose={onClose}
      width={640}
      footer={
        <>
          <span style={{ marginRight: "auto", fontFamily: font.serif, fontSize: 18, fontWeight: 700, color: color.gfa800 }}>{formatCurrency(total)}</span>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button icon={<IconCheck size={13} />} onClick={save}>Confirm Order</Button>
        </>
      }
    >
      <div style={{ marginBottom: 18 }}>
        <Label htmlFor="so-customer">Customer</Label>
        <Select
          id="so-customer"
          value={String(customerId)}
          onChange={(v) => {
            setCustomerId(Number(v));
            setLines((ls) => ls.map((l) => ({ ...l, price: null })));
          }}
          options={customers.map((c) => ({ value: String(c.id), label: c.name }))}
        />
        <div style={{ fontFamily: font.sans, fontSize: 11.5, color: color.gfa300, marginTop: 6, display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
          <Tag label={customer.type} />
          <span>Terms: <strong style={{ color: color.gfa800 }}>{customer.creditTerms}</strong></span>
          <span>Credit limit: <strong style={{ color: color.gfa800 }}>{formatCurrency(customer.creditLimit)}</strong></span>
        </div>
      </div>

      <div style={{ marginBottom: 18 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
          <Label>Line items</Label>
          <Button variant="secondary" size="small" icon={<IconPlus size={12} />} onClick={() => setLines((ls) => [...ls, { productId: 0, qty: 1, price: null }])}>Add line</Button>
        </div>
        <div style={{ border: `1px solid ${color.gfa100}`, borderRadius: 10, overflow: "hidden" }}>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,2.2fr) 76px 108px 100px 36px", gap: 8, background: color.gfa50, padding: "8px 12px", borderBottom: `1px solid ${color.gfa100}` }}>
            {["Product", "Qty", "Unit price", "Subtotal", ""].map((h) => (
              <div key={h} style={{ fontFamily: font.sans, fontSize: 11, fontWeight: 600, color: color.gfa300, textTransform: "uppercase", letterSpacing: 0.4 }}>{h}</div>
            ))}
          </div>
          {lines.map((l, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "minmax(0,2.2fr) 76px 108px 100px 36px", gap: 8, padding: "10px 12px", borderBottom: i < lines.length - 1 ? `1px solid ${color.gfa50}` : "none", alignItems: "center" }}>
              <Select value={String(l.productId)} onChange={(v) => setLine(i, { productId: Number(v), price: null })} options={[{ value: "0", label: "Select product…" }, ...CATALOGUE.map((p) => ({ value: String(p.id), label: p.name }))]} />
              <NumberInput value={l.qty} onChange={(v) => setLine(i, { qty: v })} min={1} />
              <NumberInput value={priceOf(l)} onChange={(v) => setLine(i, { price: v })} min={0} />
              <div style={{ fontFamily: font.serif, fontSize: 13, fontWeight: 700, color: color.gfa800 }}>{formatCurrency(num(l.qty) * priceOf(l))}</div>
              <button onClick={() => setLines((ls) => ls.filter((_, idx) => idx !== i))} disabled={lines.length === 1} aria-label="Remove line" style={{ background: "none", border: "none", cursor: lines.length === 1 ? "not-allowed" : "pointer", color: lines.length === 1 ? color.gfa100 : color.statusRed, display: "flex", alignItems: "center", justifyContent: "center", minHeight: 36 }}>
                <IconTrash size={15} />
              </button>
            </div>
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", background: color.gfa50, borderTop: `1px solid ${color.gfa100}` }}>
            <span style={{ fontFamily: font.sans, fontSize: 12.5, color: color.gfa300 }}>{formatNumber(units)} units · {customer.type} pricing applied</span>
            <span style={{ fontFamily: font.serif, fontSize: 20, fontWeight: 700, color: color.gfa800 }}>{formatCurrency(total)}</span>
          </div>
        </div>
        {showErrors && error && <div style={{ fontFamily: font.sans, fontSize: 11.5, color: color.statusRed, marginTop: 5 }}>{error}</div>}
        {overCredit && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: font.sans, fontSize: 11.5, color: color.statusAmber, marginTop: 6, fontWeight: 600 }}>
            <IconWarning size={13} /> This order exceeds the customer's credit limit of {formatCurrency(customer.creditLimit)}
          </div>
        )}
      </div>

      <div style={{ marginBottom: 18 }}>
        <Label>Add-ons & services</Label>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ padding: "11px 14px", background: installment ? color.gfa50 : color.white, borderRadius: 8, border: `1.5px solid ${installment ? color.gfa500 : color.gfa100}` }}>
            <Checkbox checked={installment} onChange={setInstallment} label="Installment / financing (subject to credit approval)" />
          </div>
          <div style={{ padding: "11px 14px", background: warranty ? color.gfa50 : color.white, borderRadius: 8, border: `1.5px solid ${warranty ? color.gfa500 : color.gfa100}` }}>
            <Checkbox checked={warranty} onChange={setWarranty} label="Extended warranty (+1 year beyond standard)" />
          </div>
          <div style={{ padding: "11px 14px", background: color.white, borderRadius: 8, border: `1.5px solid ${color.gfa100}` }}>
            <Label htmlFor="so-install">Schedule installation (optional)</Label>
            <div style={{ maxWidth: 220 }}>
              <DateInput id="so-install" value={installDate} onChange={setInstallDate} />
            </div>
          </div>
        </div>
      </div>

      <div>
        <Label htmlFor="so-notes">Order notes</Label>
        <Textarea id="so-notes" value={notes} onChange={setNotes} rows={2} placeholder="Delivery instructions, special requests…" />
      </div>
    </Modal>
  );
}

// ─── New service request modal ──────────────────────────────────────────

function ServiceModal({ customers, nextNumber, onClose, onSave }: { customers: Customer[]; nextNumber: string; onClose: () => void; onSave: (s: ServiceRequest) => void }) {
  const [customerId, setCustomerId] = useState<number>(customers[0].id);
  const [productId, setProductId] = useState<number>(CATALOGUE[0].id);
  const [issue, setIssue] = useState("");
  const [showErrors, setShowErrors] = useState(false);

  function save() {
    setShowErrors(true);
    if (!issue.trim()) return;
    const c = customers.find((x) => x.id === customerId)!;
    const p = CATALOGUE.find((x) => x.id === productId)!;
    onSave({ id: Date.now(), reqNumber: nextNumber, customerId, customerName: c.name, product: p.name, sku: p.sku, issue: issue.trim(), status: "Open", date: new Date().toISOString().slice(0, 10), tech: "Unassigned" });
  }

  return (
    <Modal title={`New Service Request · ${nextNumber}`} onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save}>Log Request</Button></>}>
      <div style={{ marginBottom: 14 }}>
        <Label htmlFor="sr-customer">Customer</Label>
        <Select id="sr-customer" value={String(customerId)} onChange={(v) => setCustomerId(Number(v))} options={customers.map((c) => ({ value: String(c.id), label: c.name }))} />
      </div>
      <div style={{ marginBottom: 14 }}>
        <Label htmlFor="sr-product">Product</Label>
        <Select id="sr-product" value={String(productId)} onChange={(v) => setProductId(Number(v))} options={CATALOGUE.map((p) => ({ value: String(p.id), label: p.name }))} />
      </div>
      <div>
        <Label htmlFor="sr-issue">Issue description</Label>
        <Textarea id="sr-issue" value={issue} onChange={setIssue} rows={3} placeholder="What is the customer reporting?" />
        {showErrors && !issue.trim() && <div style={{ fontFamily: font.sans, fontSize: 11.5, color: color.statusRed, marginTop: 5 }}>Describe the issue</div>}
      </div>
    </Modal>
  );
}

// ─── Segmentation analytics ─────────────────────────────────────────────

function Segmentation({ customers }: { customers: Customer[] }) {
  const totalLTV = customers.reduce((s, c) => s + c.lifetimeValue, 0);
  const byType = TYPES.map((t) => ({ name: t, value: customers.filter((c) => c.type === t).length, ltv: customers.filter((c) => c.type === t).reduce((s, c) => s + c.lifetimeValue, 0) })).filter((d) => d.value > 0);
  const bySeg = SEGMENTS.map((s) => {
    const list = customers.filter((c) => c.segment === s);
    const ltv = list.reduce((a, c) => a + c.lifetimeValue, 0);
    const orders = list.reduce((a, c) => a + c.totalOrders, 0);
    return { segment: s, count: list.length, ltv, share: totalLTV ? Math.round((ltv / totalLTV) * 100) : 0, avgOrder: orders ? Math.round(ltv / orders) : 0 };
  });
  const atRisk = customers.filter((c) => c.segment === "At Risk").length;

  type SegRow = (typeof bySeg)[number] & { id: string };
  const segColumns: Column<SegRow>[] = [
    { key: "seg", label: "Segment", render: (r) => <Badge label={r.segment} tone={segmentTone(r.segment)} /> },
    { key: "count", label: "Customers", sortable: true, sortValue: (r) => r.count, render: (r) => r.count },
    { key: "ltv", label: "Lifetime value", sortable: true, sortValue: (r) => r.ltv, render: (r) => <span style={{ fontFamily: font.serif, fontWeight: 700, color: color.gfa800 }}>{formatCurrency(r.ltv)}</span> },
    { key: "share", label: "Share of value", sortable: true, sortValue: (r) => r.share, render: (r) => `${r.share}%` },
    { key: "avg", label: "Avg order", sortable: true, sortValue: (r) => r.avgOrder, render: (r) => formatCurrency(r.avgOrder) },
  ];
  const segRows: SegRow[] = bySeg.map((r) => ({ ...r, id: r.segment }));

  return (
    <div>
      <div className="grid-kpi" style={{ display: "grid", gap: 16, marginBottom: 20 }}>
        <KPICard label="Customers" value={String(customers.length)} caption={`${byType.length} customer types`} icon={<IconNetwork size={18} />} />
        <KPICard label="Total lifetime value" value={formatCurrencyCompact(totalLTV)} caption="Across all accounts" icon={<IconMoney size={18} />} />
        <KPICard label="At-risk accounts" value={String(atRisk)} caption="Order frequency dropping" icon={<IconWarning size={18} />} alertLabel={atRisk > 0 ? "Requires attention" : undefined} />
      </div>
      <div className="charts-row" style={{ display: "grid", gap: 16, marginBottom: 16 }}>
        <Card padded={false}>
          <div style={{ padding: "20px 20px 0" }}>
            <CardHeader title="Lifetime value by segment" action={<InfoTooltip text="Lifetime value = total revenue from all orders a customer has placed since joining. Figures in ₱ millions." />} subtitle="₱ millions, all time" />
          </div>
          <div style={{ padding: "0 20px 20px", height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bySeg.map((s) => ({ ...s, m: Math.round((s.ltv / 1_000_000) * 10) / 10 }))} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }} barSize={18}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridColor} horizontal={false} />
                <XAxis type="number" tick={chartTheme.axisTick} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="segment" width={80} tick={{ ...chartTheme.axisTick, fill: color.gfa800 }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => `₱${v}M`} contentStyle={chartTheme.tooltipContentStyle} />
                <Bar dataKey="m" name="Lifetime value" radius={[0, 4, 4, 0]}>
                  {bySeg.map((_, i) => (
                    <Cell key={i} fill={RAMP[i]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card padded={false}>
          <div style={{ padding: "20px 20px 0" }}>
            <CardHeader title="Customers by type" subtitle="Number of accounts" />
          </div>
          <div style={{ padding: "0 20px 20px", display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 150, height: 150, flexShrink: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={byType} dataKey="value" innerRadius={44} outerRadius={70} strokeWidth={2} stroke={color.white}>
                    {byType.map((_, i) => (
                      <Cell key={i} fill={RAMP[i]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={chartTheme.tooltipContentStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 8 }}>
              {byType.map((d, i) => (
                <div key={d.name} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 2, background: RAMP[i], flexShrink: 0 }} />
                  <span style={{ fontFamily: font.sans, fontSize: 12, color: color.gfa800, flex: 1 }}>{d.name}</span>
                  <span style={{ fontFamily: font.serif, fontSize: 13, fontWeight: 600, color: color.gfa800 }}>{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
      <Card>
        <CardHeader title="Segment breakdown" subtitle="Where the value sits, and where it's at risk" />
        <Table columns={segColumns} rows={segRows} pageSize={8} />
      </Card>
    </div>
  );
}

// ─── Main module ────────────────────────────────────────────────────────

type SubView = "customers" | "orders" | "service" | "segments";

export default function Sales() {
  const { orders, addOrder, updateOrderStatus } = useSalesStore();
  const [subView, setSubView] = useState<SubView>("customers");
  const [custView, setCustView] = useState<"grid" | "table">("grid");
  const [customers, setCustomers] = useState<Customer[]>(CUSTOMERS);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<CustomerType | "">("");
  const [filterSeg, setFilterSeg] = useState<Segment | "">("");
  const [customerId, setCustomerId] = useState<number | null>(null);
  const [orderFor, setOrderFor] = useState<{ customerId?: number } | null>(null);

  const [orderSearch, setOrderSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState<OrderStatus | "all">("all");
  const [orderId, setOrderId] = useState<number | null>(null);

  const [serviceReqs, setServiceReqs] = useState<ServiceRequest[]>(INITIAL_SERVICE);
  const [srSearch, setSrSearch] = useState("");
  const [srFilter, setSrFilter] = useState<SRStatus | "">("");
  const [newSR, setNewSR] = useState(false);
  const toast = useToast();

  const filteredCustomers = useMemo(() => {
    const q = search.toLowerCase();
    return customers.filter((c) => {
      if (q && !c.name.toLowerCase().includes(q) && !c.contactPerson.toLowerCase().includes(q)) return false;
      if (filterType && c.type !== filterType) return false;
      if (filterSeg && c.segment !== filterSeg) return false;
      return true;
    });
  }, [customers, search, filterType, filterSeg]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.toLowerCase();
    return orders.filter((o) => {
      if (q && !o.orderNumber.toLowerCase().includes(q) && !o.customerName.toLowerCase().includes(q)) return false;
      if (orderFilter !== "all" && o.status !== orderFilter) return false;
      return true;
    });
  }, [orders, orderSearch, orderFilter]);

  const filteredSR = useMemo(() => {
    const q = srSearch.toLowerCase();
    return serviceReqs.filter((s) => {
      if (q && !s.reqNumber.toLowerCase().includes(q) && !s.customerName.toLowerCase().includes(q) && !s.product.toLowerCase().includes(q)) return false;
      if (srFilter && s.status !== srFilter) return false;
      return true;
    });
  }, [serviceReqs, srSearch, srFilter]);

  const nextOrderNumber = useMemo(() => `ORD-${orders.reduce((m, o) => Math.max(m, parseInt(o.orderNumber.replace(/\D/g, ""), 10) || 0), 28000) + 1}`, [orders]);
  const nextSRNumber = useMemo(() => `SR-${serviceReqs.reduce((m, s) => Math.max(m, parseInt(s.reqNumber.replace(/\D/g, ""), 10) || 0), 1000) + 1}`, [serviceReqs]);

  const selectedCustomer = customerId !== null ? customers.find((c) => c.id === customerId) ?? null : null;
  const selectedOrder = orderId !== null ? orders.find((o) => o.id === orderId) ?? null : null;
  const openOrders = orders.filter((o) => o.status !== "Paid").length;
  const openSR = serviceReqs.filter((s) => s.status !== "Resolved").length;

  function saveOrder(o: SalesOrder) {
    addOrder(o);
    setOrderFor(null);
    setSubView("orders");
    toast(`✓ ${o.orderNumber} created`);
  }

  async function advanceOrder(id: number, status: OrderStatus) {
    try {
      await updateOrderStatus(id, status);
      toast(`✓ Marked as ${status}`);
    } catch (error) {
      toast(error instanceof Error ? error.message : "Unable to update order");
    }
  }

  function addNote(id: number, text: string) {
    const date = new Date().toISOString().slice(0, 16).replace("T", " ");
    setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, activity: [{ id: Date.now(), type: "note", text, date, user: "Anika Kowalski" }, ...c.activity] } : c)));
    toast("✓ Note added");
  }

  function advanceSR(id: number, status: SRStatus) {
    setServiceReqs((prev) => prev.map((s) => (s.id === id ? { ...s, status, tech: s.tech === "Unassigned" && status === "In Progress" ? "Anika Kowalski" : s.tech } : s)));
    toast(`✓ Request ${status === "Resolved" ? "resolved" : "started"}`);
  }

  const customerColumns: Column<Customer>[] = [
    { key: "name", label: "Customer", sortable: true, sortValue: (c) => c.name.toLowerCase(), render: (c) => (<div><div style={{ fontFamily: font.sans, fontSize: 13.5, fontWeight: 500, color: color.gfa800 }}>{c.name}</div><div style={{ fontSize: 11, color: color.gfa300 }}>{c.contactPerson}</div></div>) },
    { key: "type", label: "Type", sortable: true, sortValue: (c) => c.type, render: (c) => <Tag label={c.type} /> },
    { key: "seg", label: "Segment", sortable: true, sortValue: (c) => c.segment, render: (c) => <Badge label={c.segment} tone={segmentTone(c.segment)} /> },
    { key: "terms", label: "Credit terms", render: (c) => c.creditTerms },
    { key: "ltv", label: "Lifetime value", sortable: true, sortValue: (c) => c.lifetimeValue, render: (c) => <span style={{ fontFamily: font.serif, fontWeight: 700, color: color.gfa800 }}>{formatCurrency(c.lifetimeValue)}</span> },
    { key: "orders", label: "Orders", sortable: true, sortValue: (c) => c.totalOrders, render: (c) => c.totalOrders },
    { key: "avg", label: "Avg order", sortable: true, sortValue: (c) => c.avgOrderSize, render: (c) => formatCurrency(c.avgOrderSize) },
  ];

  const orderColumns: Column<SalesOrder>[] = [
    { key: "no", label: "Order", sortable: true, sortValue: (o) => o.orderNumber, render: (o) => (<div><div style={{ fontFamily: font.sans, fontSize: 13.5, fontWeight: 600, color: color.gfa800 }}>{o.orderNumber}</div><div style={{ fontSize: 11, color: color.gfa300 }}>{formatDate(o.date)}</div></div>) },
    { key: "cust", label: "Customer", sortable: true, sortValue: (o) => o.customerName.toLowerCase(), render: (o) => o.customerName },
    { key: "items", label: "Items", render: (o) => (<div><div style={{ fontSize: 12.5 }}>{o.items.length} product{o.items.length > 1 ? "s" : ""}</div><div style={{ fontSize: 11, color: color.gfa300 }}>{formatNumber(orderUnits(o))} units</div></div>) },
    { key: "total", label: "Total", sortable: true, sortValue: (o) => orderTotal(o), render: (o) => <span style={{ fontFamily: font.serif, fontSize: 15, fontWeight: 700, color: color.gfa800 }}>{formatCurrency(orderTotal(o))}</span> },
    { key: "addons", label: "Add-ons", render: (o) => <AddOnTags o={o} /> },
    { key: "status", label: "Status", sortable: true, sortValue: (o) => ORDER_STEPS.indexOf(o.status), render: (o) => <Badge label={o.status} tone={orderStatusTone(o.status)} /> },
  ];

  const srColumns: Column<ServiceRequest>[] = [
    { key: "no", label: "Request", sortable: true, sortValue: (s) => s.reqNumber, render: (s) => <span style={{ fontFamily: font.sans, fontSize: 13.5, fontWeight: 600, color: color.gfa800 }}>{s.reqNumber}</span> },
    { key: "cust", label: "Customer", render: (s) => s.customerName },
    { key: "product", label: "Product", render: (s) => (<div><div style={{ fontSize: 12.5 }}>{s.product}</div><div style={{ fontSize: 11, color: color.gfa300 }}>{s.sku}</div></div>) },
    { key: "issue", label: "Issue", render: (s) => <div style={{ maxWidth: 260, lineHeight: 1.4, fontSize: 12.5 }}>{s.issue}</div> },
    { key: "tech", label: "Technician", sortable: true, sortValue: (s) => s.tech, render: (s) => <span style={{ color: s.tech === "Unassigned" ? color.statusRed : color.ink, fontWeight: s.tech === "Unassigned" ? 600 : 400 }}>{s.tech}</span> },
    { key: "date", label: "Logged", sortable: true, sortValue: (s) => s.date, render: (s) => formatDate(s.date) },
    {
      key: "status",
      label: "Status",
      sortable: true,
      sortValue: (s) => SR_STATUSES.indexOf(s.status),
      render: (s) => (
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Badge label={s.status} tone={srTone(s.status)} />
          {s.status !== "Resolved" && (
            <Button variant="secondary" size="small" onClick={() => advanceSR(s.id, s.status === "Open" ? "In Progress" : "Resolved")}>
              {s.status === "Open" ? "Start" : "Resolve"}
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Sales & Customers"
        description={`${customers.length} customers · ${openOrders} open orders · ${openSR} open service requests`}
        action={<Button icon={<IconPlus size={13} />} onClick={() => setOrderFor({})}>New Order</Button>}
      />

      <div style={{ marginBottom: 20 }}>
        <Tabs
          tabs={[
            { id: "customers", label: "Customer Directory", count: customers.length },
            { id: "orders", label: "Sales Orders", count: orders.length },
            { id: "service", label: "Service Requests", count: openSR },
            { id: "segments", label: "Segmentation" },
          ]}
          active={subView}
          onChange={setSubView}
        />
      </div>

      {subView === "customers" && (
        <div>
          <Card style={{ marginBottom: 16, padding: "14px 16px" }}>
            <FilterBar>
              <SearchInput value={search} onChange={setSearch} placeholder="Search customers or contacts…" />
              <Select value={filterType} onChange={(v) => setFilterType(v as CustomerType | "")} options={[{ value: "", label: "All Types" }, ...TYPES.map((t) => ({ value: t, label: t }))]} />
              <Select value={filterSeg} onChange={(v) => setFilterSeg(v as Segment | "")} options={[{ value: "", label: "All Segments" }, ...SEGMENTS.map((s) => ({ value: s, label: s }))]} />
              <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10 }}>
                <ExportButton what="customer list" />
                <SegmentedControl value={custView} onChange={setCustView} options={[{ value: "grid", label: "Cards" }, { value: "table", label: "Table" }]} />
              </div>
            </FilterBar>
          </Card>
          {filteredCustomers.length === 0 ? (
            <Card><EmptyState icon={<IconSales size={28} />} message="No customers match your filters." /></Card>
          ) : custView === "grid" ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(270px, 1fr))", gap: 16 }}>
              {filteredCustomers.map((c) => (
                <CustomerCard key={c.id} customer={c} onClick={() => setCustomerId(c.id)} />
              ))}
            </div>
          ) : (
            <Card><Table columns={customerColumns} rows={filteredCustomers} onRowClick={(c) => setCustomerId(c.id)} pageSize={8} /></Card>
          )}
        </div>
      )}

      {subView === "orders" && (
        <div>
          <Card style={{ marginBottom: 16, padding: "14px 16px" }}>
            <FilterBar>
              <SearchInput value={orderSearch} onChange={setOrderSearch} placeholder="Search by order number or customer…" />
              <SegmentedControl value={orderFilter} onChange={setOrderFilter} options={[{ value: "all" as const, label: `All (${orders.length})` }, ...[...ORDER_STEPS, "Cancelled" as const].map((s) => ({ value: s, label: `${s} (${orders.filter((o) => o.status === s).length})` }))]} />
              <div style={{ marginLeft: "auto" }}><ExportButton what="sales orders" /></div>
            </FilterBar>
          </Card>
          <Card><Table columns={orderColumns} rows={filteredOrders} onRowClick={(o) => setOrderId(o.id)} pageSize={8} emptyMessage="No orders match." /></Card>
        </div>
      )}

      {subView === "service" && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 16 }}>
            {SR_STATUSES.map((s) => {
              const count = serviceReqs.filter((r) => r.status === s).length;
              const active = srFilter === s;
              const tone = s === "Open" ? color.statusRed : s === "In Progress" ? color.statusAmber : color.statusGreen;
              return (
                <button key={s} onClick={() => setSrFilter(active ? "" : s)} aria-pressed={active} style={{ textAlign: "left", background: color.white, borderRadius: radius.card, padding: "14px 18px", border: `1.5px solid ${active ? tone : color.gfa100}`, cursor: "pointer", boxShadow: shadow.rest }}>
                  <div style={{ fontFamily: font.serif, fontSize: 26, fontWeight: 700, color: tone, lineHeight: 1 }}>{count}</div>
                  <div style={{ fontFamily: font.sans, fontSize: 12.5, color: color.gfa300, marginTop: 4 }}>{s}{active ? " · filtered" : ""}</div>
                </button>
              );
            })}
          </div>
          <Card style={{ marginBottom: 16, padding: "14px 16px" }}>
            <FilterBar>
              <SearchInput value={srSearch} onChange={setSrSearch} placeholder="Search by request, customer or product…" />
              <div style={{ marginLeft: "auto" }}><Button icon={<IconPlus size={13} />} onClick={() => setNewSR(true)}>New Request</Button></div>
            </FilterBar>
          </Card>
          <Card><Table columns={srColumns} rows={filteredSR} pageSize={8} emptyMessage="No service requests match." /></Card>
        </div>
      )}

      {subView === "segments" && <Segmentation customers={customers} />}

      {selectedCustomer && (
        <CustomerDrawer
          customer={selectedCustomer}
          orders={orders}
          serviceReqs={serviceReqs}
          onClose={() => setCustomerId(null)}
          onCreateOrder={() => {
            setCustomerId(null);
            setOrderFor({ customerId: selectedCustomer.id });
          }}
          onAddNote={addNote}
        />
      )}
      {selectedOrder && <OrderDrawer order={selectedOrder} onClose={() => setOrderId(null)} onAdvance={advanceOrder} />}
      {orderFor && <OrderModal initialCustomerId={orderFor.customerId} customers={customers} nextNumber={nextOrderNumber} onClose={() => setOrderFor(null)} onSave={saveOrder} />}
      {newSR && (
        <ServiceModal
          customers={customers}
          nextNumber={nextSRNumber}
          onClose={() => setNewSR(false)}
          onSave={(s) => {
            setServiceReqs((prev) => [s, ...prev]);
            setNewSR(false);
            toast(`✓ ${s.reqNumber} logged`);
          }}
        />
      )}
    </div>
  );
}
