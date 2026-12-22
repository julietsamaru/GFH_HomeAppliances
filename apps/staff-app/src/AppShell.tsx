import { useRef, useState, type ReactNode } from "react";
import { color } from "./design-system/tokens";
import { ToastProvider } from "./design-system/toast";
import type { GfaUser, NotificationItem } from "./design-system/account";
import { Sidebar, type NavKey } from "./Sidebar";
import { TopBar } from "./TopBar";
import AdminDashboard from "./AdminDashboard";
import StaffDashboard from "./StaffDashboard";
import Inventory from "./Inventory";
import Products from "./Products";
import Procurement from "./Procurement";
import Sales from "./Sales";
import POS from "./POS";
import Reports from "./Reports";
import DeliveryManagement from "./DeliveryManagement";
import StaffManagement from "./StaffManagement";
import { SalesStoreProvider } from "./sales-store";
import { InventoryStoreProvider } from "./inventory-store";

const SEED_NOTIFICATIONS: NotificationItem[] = [
  { id: "n1", category: "Stock", text: "FrostPoint 18000 BTU Window AC is below reorder level at Warehouse A.", time: "2026-09-27T08:40:00", read: false },
  { id: "n2", category: "Order", text: "New order #ORD-8831 placed by Horizon Electronics.", time: "2026-09-27T07:15:00", read: false },
  { id: "n3", category: "Service", text: "3 new warranty claims filed for GFA-CB15 serial range.", time: "2026-09-26T16:02:00", read: false },
  { id: "n4", category: "PO", text: "PO #PO-2847 approved and dispatched to supplier.", time: "2026-09-26T11:30:00", read: true },
];

const ROLE_MODULES: Record<string, NavKey[]> = {
  Admin: ["dashboard", "inventory", "products", "procurement", "delivery", "sales", "pos", "reports", "staff"],
  Manager: ["dashboard", "inventory", "products", "procurement", "delivery", "sales", "pos"],
  Staff: ["dashboard", "pos"],
};

const MODULE_LABELS: Record<NavKey, string> = {
  dashboard: "Dashboard",
  inventory: "Inventory",
  products: "Products",
  procurement: "Supplier & Procurement",
  sales: "Sales & Customers",
  pos: "Point of Sale",
  reports: "Reports",
  delivery: "Delivery Management",
  staff: "Staff Management",
};

const IS_ADMIN_PORTAL = import.meta.env.VITE_PORTAL === "admin";

export function AppShell({
  user,
  onLogout,
}: {
  user: {
    name: string;
    email: string;
    role: string;
    initials: string;
  };
  onLogout: () => void;
}) {
  const allowedModules = ROLE_MODULES[user.role] ?? [];
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeNav, setActiveNav] = useState<NavKey>("dashboard");
  const [visited, setVisited] = useState<Set<NavKey>>(new Set(["dashboard"]));
  const mainRef = useRef<HTMLElement>(null);

  function navigate(key: NavKey) {
    if (!allowedModules.includes(key)) return;

    setActiveNav(key);
    setVisited((previous) =>
      previous.has(key) ? previous : new Set(previous).add(key),
    );
    mainRef.current?.scrollTo({ top: 0 });
  }

  const MODULES: Record<NavKey, () => ReactNode> = {
    dashboard: () =>
      IS_ADMIN_PORTAL
        ? <AdminDashboard />
        : <StaffDashboard onOpenPOS={() => navigate("pos")} />,
    inventory: () => <Inventory />,
    products: () => <Products />,
    procurement: () => <Procurement userRole={user.role} />,
    delivery: () => <DeliveryManagement />,
    staff: () => <StaffManagement />,
    sales: () => <Sales />,
    pos: () => <POS />,
    reports: () => <Reports user={user} />,
  };

  const [notifications, setNotifications] = useState(SEED_NOTIFICATIONS);
  const [profile, setProfile] = useState({
    name: user.name,
    email: user.email,
  });

  const gfaUser: GfaUser = {
    name: profile.name,
    email: profile.email,
    role: user.role,
    org: "GFH Corp - Home Appliances",
    initials: user.initials,
    lastSignIn: "Today, 8:12 AM",
  };

  const topBar = (
    <TopBar
      activeNav={activeNav}
      user={gfaUser}
      onLogout={onLogout}
      onSaveProfile={(patch) => setProfile(patch)}
      notifications={notifications}
      onMarkAllRead={() =>
        setNotifications((previous) =>
          previous.map((notification) => ({
            ...notification,
            read: true,
          })),
        )
      }
      onDismissNotification={(id) =>
        setNotifications((previous) =>
          previous.filter((notification) => notification.id !== id),
        )
      }
    />
  );

  const pageContent = (
    <>
      {allowedModules.map((key) => {
        if (!visited.has(key)) return null;

        return (
          <div
            key={key}
            style={{ display: key === activeNav ? "block" : "none" }}
          >
            {MODULES[key]()}
          </div>
        );
      })}
    </>
  );

  return (
    <ToastProvider>
      <SalesStoreProvider>
        <InventoryStoreProvider>
          {IS_ADMIN_PORTAL ? (
            // ADMIN: vertical management workspace
            <div
              style={{
                display: "flex",
                height: "100%",
                minHeight: 0,
                overflow: "hidden",
                background: "#F1F4F8",
              }}
            >
              <Sidebar
                collapsed={sidebarCollapsed}
                onToggle={() => setSidebarCollapsed((value) => !value)}
                activeNav={activeNav}
                onNavChange={navigate}
                division="Home Appliances"
                userName={gfaUser.name}
                userInitials={gfaUser.initials}
                userRole={gfaUser.role}
              />

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  flex: 1,
                  minWidth: 0,
                  minHeight: 0,
                  overflow: "hidden",
                }}
              >
                {topBar}
                <main
                  ref={mainRef}
                  style={{
                    flex: 1,
                    minHeight: 0,
                    overflowY: "auto",
                    background: "#F1F4F8",
                    padding: 28,
                  }}
                >
                  {pageContent}
                </main>
              </div>
            </div>
          ) : (
            // STAFF: horizontal operations workspace
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                height: "100%",
                minHeight: 0,
                overflow: "hidden",
                background: "#EFF6FC",
              }}
            >
              {topBar}

              <nav
                aria-label="Staff navigation"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  flexShrink: 0,
                  padding: "12px 28px",
                  background: "#FFFFFF",
                  borderBottom: "1px solid #DCE8F3",
                }}
              >
                <div
                  style={{
                    marginRight: 18,
                    color: "#7890A8",
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: "1.2px",
                  }}
                >
                  WORKSPACE
                </div>

                {allowedModules.map((key) => {
                  const active = activeNav === key;
                  const isPOS = key === "pos";

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => navigate(key)}
                      aria-current={active ? "page" : undefined}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 9,
                        padding: "11px 18px",
                        border: active
                          ? "1px solid #1765A5"
                          : "1px solid transparent",
                        borderRadius: 9,
                        background: active
                          ? "#1765A5"
                          : isPOS
                            ? "#EAF3FC"
                            : "transparent",
                        color: active
                          ? "#FFFFFF"
                          : isPOS
                            ? "#1765A5"
                            : "#536B82",
                        fontSize: 13,
                        fontWeight: 700,
                        cursor: "pointer",
                        transition: "all 150ms ease",
                      }}
                    >
                      <span>{key === "dashboard" ? "â–¦" : "â–£"}</span>
                      {MODULE_LABELS[key]}
                      {isPOS && (
                        <span
                          style={{
                            marginLeft: 3,
                            padding: "3px 6px",
                            borderRadius: 5,
                            background: active
                              ? "rgba(255,255,255,0.18)"
                              : "#D4E8FA",
                            color: active ? "#FFFFFF" : "#1765A5",
                            fontSize: 9,
                            fontWeight: 800,
                          }}
                        >
                          POS
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              <main
                ref={mainRef}
                style={{
                  flex: 1,
                  minHeight: 0,
                  overflowY: "auto",
                  background: "#EFF6FC",
                  padding: 28,
                }}
              >
                {pageContent}
              </main>
            </div>
          )}
        </InventoryStoreProvider>
      </SalesStoreProvider>
    </ToastProvider>
  );
}



