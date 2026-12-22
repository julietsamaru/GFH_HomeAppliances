import { supabase } from "../lib/supabase";

export type DirectorySupplier = {
  id: number;
  name: string;
  contact: string;
  email: string;
  phone: string;
  address: string;
  status: string;
  createdAt: string;
};

export type NewSupplier = {
  name: string;
  contact: string;
  email: string;
  phone: string;
  address: string;
  status: string;
};

type SupplierRow = {
  id: number;
  supplier_name: string;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  status: string;
  created_at: string;
};

function mapSupplier(row: SupplierRow): DirectorySupplier {
  return {
    id: Number(row.id),
    name: row.supplier_name,
    contact: row.contact_person ?? "",
    email: row.email ?? "",
    phone: row.phone ?? "",
    address: row.address ?? "",
    status: row.status,
    createdAt: row.created_at,
  };
}

export async function fetchSuppliers(): Promise<DirectorySupplier[]> {
  const { data, error } = await supabase
    .from("suppliers")
    .select("id, supplier_name, contact_person, email, phone, address, status, created_at")
    .order("id");

  if (error) throw error;
  return ((data ?? []) as SupplierRow[]).map(mapSupplier);
}

export async function createSupplier(input: NewSupplier): Promise<DirectorySupplier> {
  const { data, error } = await supabase
    .from("suppliers")
    .insert({
      supplier_name: input.name.trim(),
      contact_person: input.contact.trim() || null,
      email: input.email.trim() || null,
      phone: input.phone.trim() || null,
      address: input.address.trim() || null,
      status: input.status,
    })
    .select("id, supplier_name, contact_person, email, phone, address, status, created_at")
    .single();

  if (error) throw error;
  return mapSupplier(data as SupplierRow);
}
