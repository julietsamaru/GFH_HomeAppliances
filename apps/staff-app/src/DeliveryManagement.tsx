import { useEffect, useMemo, useState } from "react";
import { color, font, radius } from "./design-system/tokens";
import { useToast } from "./design-system/toast";
import {
  fetchDeliveryLocations,
  updateDeliveryLocation,
  type DeliveryLocation,
} from "./data/deliveryLocationsApi";

type LocationNode = DeliveryLocation & {
  children: LocationNode[];
};

function buildTree(locations: DeliveryLocation[]): LocationNode[] {
  const nodes = new Map<number, LocationNode>();

  locations.forEach((location) => {
    nodes.set(location.id, { ...location, children: [] });
  });

  const roots: LocationNode[] = [];

  nodes.forEach((node) => {
    if (node.parent_id !== null) {
      const parent = nodes.get(node.parent_id);
      if (parent) parent.children.push(node);
      else roots.push(node);
    } else {
      roots.push(node);
    }
  });

  const sortNodes = (items: LocationNode[]) => {
    items.sort((a, b) => a.name.localeCompare(b.name));
    items.forEach((item) => sortNodes(item.children));
  };

  sortNodes(roots);
  return roots;
}

function containsMatch(node: LocationNode, query: string): boolean {
  if (!query || node.name.toLowerCase().includes(query)) return true;
  return node.children.some((child) => containsMatch(child, query));
}

function SummaryCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div style={{
      background: color.white,
      border: `1px solid ${color.gfa100}`,
      borderRadius: radius.card,
      padding: "16px 18px",
      minWidth: 0,
    }}>
      <div style={{ fontFamily: font.sans, fontSize: 11, color: color.gfa300 }}>{label}</div>
      <div style={{
        fontFamily: font.serif,
        fontSize: 25,
        fontWeight: 700,
        color: color.gfa800,
        marginTop: 4,
      }}>{value}</div>
      <div style={{ fontFamily: font.sans, fontSize: 11, color: color.gfa300, marginTop: 3 }}>{detail}</div>
    </div>
  );
}

function BarangaySettings({ location }: { location: LocationNode }) {
  const toast = useToast();
  const [fee, setFee] = useState(
    location.delivery_fee === null ? "" : String(location.delivery_fee)
  );
  const [enabled, setEnabled] = useState(location.delivery_enabled);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFee(location.delivery_fee === null ? "" : String(location.delivery_fee));
    setEnabled(location.delivery_enabled);
  }, [location.delivery_fee, location.delivery_enabled]);

  async function save() {
    const trimmed = fee.trim();
    const parsedFee = trimmed === "" ? null : Number(trimmed);

    if (trimmed !== "" && (parsedFee === null || !Number.isFinite(parsedFee) || parsedFee < 0)) {
      toast("Enter a valid delivery fee of zero or more.", "red");
      return;
    }

    if (enabled && parsedFee === null) {
      toast("Enter a delivery fee before enabling this barangay.", "amber");
      return;
    }

    setSaving(true);
    const error = await updateDeliveryLocation(location.id, {
      delivery_enabled: enabled,
      delivery_fee: parsedFee,
    });
    setSaving(false);

    if (error) {
      toast(error, "red");
      return;
    }

    toast(`${location.name} delivery settings saved.`, "green");
  }

  const configured = location.delivery_fee !== null;

  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "minmax(150px, 1fr) minmax(115px, 150px) auto auto",
      alignItems: "center",
      gap: 12,
      padding: "10px 12px",
      borderTop: `1px solid ${color.gfa100}`,
      background: color.white,
    }}>
      <div style={{ minWidth: 0 }}>
        <div style={{
          fontFamily: font.sans,
          fontSize: 12.5,
          fontWeight: 500,
          color: color.gfa800,
        }}>{location.name}</div>
        <div style={{
          fontFamily: font.sans,
          fontSize: 10,
          color: color.gfa300,
          marginTop: 3,
        }}>
          {location.psgc_code} · {enabled ? "Delivery enabled" : configured ? "Disabled" : "Not configured"}
        </div>
      </div>

      <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <span style={{ fontFamily: font.sans, fontSize: 10, color: color.gfa300 }}>Delivery fee (₱)</span>
        <input
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          placeholder="Not set"
          value={fee}
          onChange={(event) => setFee(event.target.value)}
          style={{
            width: "100%",
            boxSizing: "border-box",
            border: `1px solid ${color.gfa100}`,
            borderRadius: 6,
            padding: "8px 9px",
            fontFamily: font.sans,
            fontSize: 12,
            color: color.gfa800,
            background: color.white,
          }}
        />
      </label>

      <label style={{
        display: "flex",
        alignItems: "center",
        gap: 6,
        fontFamily: font.sans,
        fontSize: 11,
        color: color.gfa800,
        whiteSpace: "nowrap",
        cursor: "pointer",
        marginTop: 15,
      }}>
        <input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} />
        Enabled
      </label>

      <button
        type="button"
        onClick={save}
        disabled={saving}
        style={{
          border: 0,
          borderRadius: 6,
          padding: "9px 13px",
          background: saving ? color.gfa100 : color.gfa800,
          color: saving ? color.gfa300 : color.white,
          fontFamily: font.sans,
          fontSize: 11,
          fontWeight: 600,
          cursor: saving ? "wait" : "pointer",
          marginTop: 15,
          whiteSpace: "nowrap",
        }}
      >{saving ? "Saving..." : "Save"}</button>
    </div>
  );
}

function LocationBranch({
  node,
  query,
}: {
  node: LocationNode;
  query: string;
}) {
  const [expanded, setExpanded] = useState(
    node.location_level === "province" ||
    node.admin_type === "highly_urbanized_city"
  );

  if (!containsMatch(node, query)) return null;

  if (node.location_level === "barangay") {
    return <BarangaySettings location={node} />;
  }

  const isProvince = node.location_level === "province";
  const subtitle = isProvince
    ? "Province"
    : node.admin_type === "highly_urbanized_city"
      ? "Highly Urbanized City"
      : node.admin_type === "component_city"
        ? "Component City"
        : "Municipality";

  const open = expanded || Boolean(query);

  return (
    <div style={{
      border: `1px solid ${color.gfa100}`,
      borderRadius: 8,
      marginTop: 9,
      overflow: "hidden",
      background: color.white,
    }}>
      <button
        type="button"
        onClick={() => setExpanded((value) => !value)}
        style={{
          width: "100%",
          border: 0,
          background: color.gfa50,
          padding: "12px 14px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          textAlign: "left",
          cursor: "pointer",
        }}
      >
        <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{
            width: 27,
            height: 27,
            borderRadius: 7,
            display: "grid",
            placeItems: "center",
            background: color.white,
            color: color.gfa800,
            fontSize: 14,
            fontWeight: 700,
          }}>{isProvince ? "P" : "L"}</span>
          <span>
            <span style={{
              display: "block",
              fontFamily: font.sans,
              fontSize: 13,
              fontWeight: 600,
              color: color.gfa800,
            }}>{node.name}</span>
            <span style={{
              display: "block",
              fontFamily: font.sans,
              fontSize: 10,
              color: color.gfa300,
              marginTop: 2,
            }}>
              {subtitle} · {node.children.length} {isProvince ? "LGUs" : "barangays"}
            </span>
          </span>
        </span>
        <span style={{ fontFamily: font.sans, fontSize: 12, color: color.gfa500 }}>
          {open ? "−" : "+"}
        </span>
      </button>

      {open && node.children.length > 0 && (
        <div style={{ padding: "0 10px 10px" }}>
          {node.children.map((child) => (
            <LocationBranch key={child.id} node={child} query={query} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function DeliveryManagement() {
  const [locations, setLocations] = useState<DeliveryLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      const result = await fetchDeliveryLocations();
      if (!active) return;
      setLocations(result.locations);
      setError(result.error);
      setLoading(false);
    }

    load();
    return () => { active = false; };
  }, []);

  const tree = useMemo(() => buildTree(locations), [locations]);
  const barangays = locations.filter((location) => location.location_level === "barangay");
  const enabledCount = barangays.filter((location) => location.delivery_enabled).length;
  const configuredCount = barangays.filter((location) => location.delivery_fee !== null).length;
  const unconfiguredCount = barangays.length - configuredCount;
  const query = search.trim().toLowerCase();

  return (
    <div style={{ padding: "24px 28px 40px", maxWidth: 1250, margin: "0 auto" }}>
      <div style={{ marginBottom: 20 }}>
        <div style={{
          fontFamily: font.serif,
          fontSize: 25,
          fontWeight: 700,
          color: color.gfa800,
        }}>Delivery Management</div>
        <p style={{
          fontFamily: font.sans,
          fontSize: 12,
          color: color.gfa300,
          margin: "6px 0 0",
          maxWidth: 620,
          lineHeight: 1.6,
        }}>
          Manage delivery coverage and fees by barangay. Only enabled barangays with a configured fee can be selected for delivery.
        </p>
      </div>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
        gap: 12,
        marginBottom: 22,
      }}>
        <SummaryCard label="Total locations" value={String(locations.length)} detail="Official geographic records" />
        <SummaryCard label="Barangays" value={String(barangays.length)} detail="Fee configuration level" />
        <SummaryCard label="Delivery enabled" value={String(enabledCount)} detail="Available for delivery" />
        <SummaryCard label="Not configured" value={String(unconfiguredCount)} detail={`${configuredCount} barangays have a fee`} />
      </div>

      <div style={{
        background: color.white,
        border: `1px solid ${color.gfa100}`,
        borderRadius: radius.card,
        padding: 18,
      }}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 14,
        }}>
          <div>
            <div style={{
              fontFamily: font.sans,
              fontSize: 14,
              fontWeight: 600,
              color: color.gfa800,
            }}>Delivery coverage</div>
            <div style={{
              fontFamily: font.sans,
              fontSize: 11,
              color: color.gfa300,
              marginTop: 3,
            }}>Expand a province or city to manage its barangays.</div>
          </div>

          <input
            type="search"
            placeholder="Search a location..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            style={{
              width: 240,
              maxWidth: "100%",
              border: `1px solid ${color.gfa100}`,
              borderRadius: 7,
              padding: "9px 11px",
              fontFamily: font.sans,
              fontSize: 12,
              color: color.gfa800,
            }}
          />
        </div>

        {loading ? (
          <div style={{ padding: 28, textAlign: "center", fontFamily: font.sans, fontSize: 12, color: color.gfa300 }}>
            Loading delivery locations...
          </div>
        ) : error ? (
          <div style={{ padding: 16, borderRadius: 8, background: "#FEF2F2", color: "#991B1B", fontFamily: font.sans, fontSize: 12 }}>
            Unable to load delivery locations: {error}
          </div>
        ) : locations.length === 0 ? (
          <div style={{ padding: 24, textAlign: "center", fontFamily: font.sans, fontSize: 12, color: color.gfa300 }}>
            No delivery locations were returned. Check the Supabase connection and location permissions.
          </div>
        ) : tree.filter((node) => containsMatch(node, query)).length === 0 ? (
          <div style={{ padding: 24, textAlign: "center", fontFamily: font.sans, fontSize: 12, color: color.gfa300 }}>
            No matching locations found.
          </div>
        ) : (
          tree.map((node) => <LocationBranch key={node.id} node={node} query={query} />)
        )}
      </div>

      <div style={{
        marginTop: 14,
        padding: "12px 14px",
        borderRadius: 8,
        background: color.gfa50,
        border: `1px solid ${color.gfa100}`,
        fontFamily: font.sans,
        fontSize: 11,
        lineHeight: 1.6,
        color: color.gfa800,
      }}>
        <strong>Important:</strong> A blank fee is unconfigured, not free delivery. Enter the actual fee and enable the barangay to make it available. A fee of ₱0 is allowed only when you intentionally configure free delivery.
      </div>
    </div>
  );
}

