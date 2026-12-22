import { supabase } from "../lib/supabase";

export type DeliveryLocation = {
  id: number;
  parent_id: number | null;
  location_level: "province" | "city_municipality" | "barangay";
  admin_type:
    | "province"
    | "component_city"
    | "municipality"
    | "highly_urbanized_city"
    | "independent_component_city";
  name: string;
  psgc_code: string;
  is_active: boolean;
  delivery_enabled: boolean;
  delivery_fee: number | null;
  sort_order: number;
};

export type DeliveryLocationSettings = {
  delivery_enabled: boolean;
  delivery_fee: number | null;
};

// Retrieve the official delivery-location hierarchy.
export async function fetchDeliveryLocations(): Promise<{
  locations: DeliveryLocation[];
  error: string;
}> {
  const { data, error } = await supabase
    .from("delivery_locations")
    .select(
      "id, parent_id, location_level, admin_type, name, psgc_code, is_active, delivery_enabled, delivery_fee, sort_order"
    )
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    console.error("Delivery locations fetch failed:", error);
    return { locations: [], error: error.message };
  }

  return {
    locations: (data ?? []).map((row) => ({
      ...row,
      id: Number(row.id),
      parent_id: row.parent_id === null ? null : Number(row.parent_id),
      delivery_fee:
        row.delivery_fee === null ? null : Number(row.delivery_fee),
    })) as DeliveryLocation[],
    error: "",
  };
}

// Save the delivery availability and fee of one location.
export async function updateDeliveryLocation(
  id: number,
  settings: DeliveryLocationSettings
): Promise<string> {
  const fee = settings.delivery_fee;

  if (settings.delivery_enabled && fee === null) {
    return "Enter a delivery fee before enabling this barangay.";
  }

  if (fee !== null && (!Number.isFinite(fee) || fee < 0)) {
    return "Enter a valid, non-negative delivery fee.";
  }

  const { data, error } = await supabase
    .from("delivery_locations")
    .update({
      delivery_enabled: settings.delivery_enabled,
      delivery_fee: fee,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("location_level", "barangay")
    .select("id");

  if (error) {
    console.error("Delivery location update failed:", error);
    return error.message;
  }

  if (!data || data.length === 0) {
    return "The location could not be updated. Check your Admin or Manager permissions.";
  }

  return "";
}
