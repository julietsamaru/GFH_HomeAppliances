
import type { ReactNode } from "react";
import { color, font, motion, radius } from "./design-system/tokens";
import {
  IconDashboard,
  IconInventory,
  IconProducts,
  IconSupplier,
  IconSales,
  IconReports,
  IconMenu,
  IconMoney,
} from "./design-system/icons";
import { Avatar } from "./design-system/account";

export type NavKey =
  | "dashboard"
  | "inventory"
  | "products"
  | "procurement"
  | "sales"
  | "pos"
  | "reports"
  | "delivery"
  | "staff";

export const NAV_ITEMS: {
  key: NavKey;
  label: string;
  icon: (size?: number) => ReactNode;
}[] = [
  { key: "dashboard", label: "Dashboard", icon: (s) => <IconDashboard size={s} /> },
  { key: "inventory", label: "Inventory", icon: (s) => <IconInventory size={s} /> },
  { key: "products", label: "Products", icon: (s) => <IconProducts size={s} /> },
  { key: "procurement", label: "Supplier & Procurement", icon: (s) => <IconSupplier size={s} /> },
  { key: "delivery", label: "Delivery Management", icon: (s) => <IconInventory size={s} /> },
  { key: "staff", label: "Staff Management", icon: (s) => <IconDashboard size={s} /> },
  { key: "sales", label: "Sales & Customers", icon: (s) => <IconSales size={s} /> },
  { key: "pos", label: "Point of Sale", icon: (s) => <IconMoney size={s} /> },
  { key: "reports", label: "Reports & Admin", icon: (s) => <IconReports size={s} /> },
];

export function Sidebar({
  collapsed,
  onToggle,
  activeNav,
  onNavChange,
  division,
  userName,
  userInitials,
  userRole,
}: {
  collapsed: boolean;
  onToggle: () => void;
  activeNav: NavKey;
  onNavChange: (key: NavKey) => void;
  division: string;
  userName: string;
  userInitials: string;
  userRole: string;
}) {
  const isAdmin = import.meta.env.VITE_PORTAL === "admin";
  const width = collapsed ? 70 : isAdmin ? 258 : 238;

  const visibleNavItems = NAV_ITEMS.filter((item) => {
    if (isAdmin) {
      if (userRole === "Admin") return true;
      if (userRole === "Manager") return item.key !== "reports" && item.key !== "staff";
      return false;
    }

    return item.key === "dashboard" || item.key === "pos";
  });

  const theme = isAdmin
    ? {
        background: "#14243D",
        accent: "#B8C9E0",
        active: "#294365",
        muted: "#A9B9CE",
        border: "rgba(255,255,255,0.12)",
        eyebrow: "MANAGEMENT",
        subtitle: "Administration workspace",
      }
    : {
        background: "#1765A5",
        accent: "#D8ECFF",
        active: "#0F518A",
        muted: "#D2E9FC",
        border: "rgba(255,255,255,0.2)",
        eyebrow: "OPERATIONS",
        subtitle: "Staff workspace",
      };

  return (
    <aside
      style={{
        width,
        flexShrink: 0,
        background: theme.background,
        display: "flex",
        flexDirection: "column",
        transition: `width ${motion.base}`,
        overflow: "hidden",
        color: "#FFFFFF",
      }}
    >
      <div
        style={{
          padding: collapsed ? "22px 0" : "24px 18px 20px",
          borderBottom: `1px solid ${theme.border}`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: collapsed ? "center" : "space-between",
            gap: 10,
          }}
        >
          {!collapsed && (
            <div>
              <div
                style={{
                  fontFamily: font.serif,
                  fontWeight: 700,
                  fontSize: 19,
                  color: "#FFFFFF",
                  whiteSpace: "nowrap",
                }}
              >
                GFH Corp
              </div>
              <div
                style={{
                  fontFamily: font.sans,
                  fontSize: 10,
                  color: theme.accent,
                  marginTop: 5,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                }}
              >
                Home Appliances
              </div>
            </div>
          )}

          <button
            onClick={onToggle}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            style={{
              background: "rgba(255,255,255,0.1)",
              border: "none",
              cursor: "pointer",
              color: "#FFFFFF",
              display: "flex",
              minWidth: 34,
              minHeight: 34,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: radius.control,
              flexShrink: 0,
            }}
          >
            <IconMenu size={18} />
          </button>
        </div>

        {!collapsed && (
          <div
            style={{
              marginTop: 22,
              padding: "10px 11px",
              borderRadius: 8,
              background: "rgba(255,255,255,0.09)",
            }}
          >
            <div
              style={{
                color: theme.accent,
                fontSize: 9,
                fontWeight: 700,
                letterSpacing: "0.14em",
              }}
            >
              {theme.eyebrow}
            </div>
            <div
              style={{
                color: "#FFFFFF",
                fontSize: 12,
                fontWeight: 600,
                marginTop: 4,
                whiteSpace: "nowrap",
              }}
            >
              {theme.subtitle}
            </div>
          </div>
        )}
      </div>

      <nav
        aria-label={isAdmin ? "Administration navigation" : "Staff operations navigation"}
        style={{
          flex: 1,
          padding: "22px 11px",
          overflowY: "auto",
        }}
      >
        {!collapsed && (
          <div
            style={{
              color: theme.accent,
              fontSize: 9,
              fontWeight: 700,
              letterSpacing: "0.13em",
              padding: "0 10px",
              marginBottom: 12,
            }}
          >
            {isAdmin ? "MANAGEMENT MENU" : "DAILY WORK"}
          </div>
        )}

        {visibleNavItems.map((item) => {
          const isActive = item.key === activeNav;
          const isPrimaryStaffAction = !isAdmin && item.key === "pos";

          return (
            <button
              key={item.key}
              onClick={() => onNavChange(item.key)}
              title={collapsed ? item.label : undefined}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                width: "100%",
                padding: collapsed ? "13px 0" : "13px 12px",
                justifyContent: collapsed ? "center" : "flex-start",
                marginBottom: 7,
                background: isActive
                  ? theme.active
                  : isPrimaryStaffAction
                    ? "rgba(255,255,255,0.14)"
                    : "transparent",
                border: isActive
                  ? "1px solid rgba(255,255,255,0.2)"
                  : "1px solid transparent",
                borderRadius: 9,
                cursor: "pointer",
                color: "#FFFFFF",
                fontFamily: font.sans,
                fontSize: 13,
                fontWeight: isActive || isPrimaryStaffAction ? 700 : 500,
                transition: `background ${motion.fast}`,
                whiteSpace: "nowrap",
                textAlign: "left",
              }}
            >
              <span style={{ display: "flex", flexShrink: 0 }}>
                {item.icon(19)}
              </span>
              {!collapsed && (
                <span style={{ flex: 1 }}>{item.label}</span>
              )}
              {!collapsed && isPrimaryStaffAction && (
                <span
                  style={{
                    fontSize: 9,
                    color: theme.accent,
                    letterSpacing: "0.06em",
                  }}
                >
                  OPEN
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 11,
          padding: collapsed ? "17px 0" : "17px 15px",
          borderTop: `1px solid ${theme.border}`,
          justifyContent: collapsed ? "center" : "flex-start",
        }}
      >
        <Avatar initials={userInitials} size={34} />

        {!collapsed && (
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontFamily: font.sans,
                fontSize: 12.5,
                fontWeight: 600,
                color: "#FFFFFF",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {userName}
            </div>
            <div
              style={{
                fontFamily: font.sans,
                fontSize: 10,
                color: theme.accent,
                marginTop: 3,
              }}
            >
              {userRole}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}


