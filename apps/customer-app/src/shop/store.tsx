
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { OnlineOrder } from "../../../../src/integration";
import { supabase } from "../lib/supabase";
import { fetchProducts, type ShopProduct } from "./products";

type Customer = {
  name: string;
  email: string;
  phone: string;
  address: string;
};

type CartLine = {
  product: ShopProduct;
  quantity: number;
};

type OrderDetails = {
  address: string;
  phone: string;
  paymentMethod?: "Cash on Delivery" | "Cash on Pickup";
  deliveryLocationId?: number | null;
};

type Store = {
  customer: Customer | null;
  products: ShopProduct[];
  productsLoading: boolean;
  productsError: string;
  cart: CartLine[];
  login: (email: string, password: string) => Promise<string>;
  register: (input: {
    name: string;
    email: string;
    phone: string;
    address: string;
    password: string;
  }) => Promise<string>;
  updateProfile: (fields: {
    name: string;
    phone: string;
    address: string;
  }) => Promise<string>;
  updateCustomer: (profile: Pick<Customer, "name" | "phone" | "address">) => void;
  logout: () => void;
  addToCart: (product: ShopProduct, quantity?: number) => void;
  setQuantity: (id: number, quantity: number) => void;
  placeOrder: (details: OrderDetails) => Promise<OnlineOrder>;
  orders: OnlineOrder[];
};

const CART_KEY = "gfh_customer_cart";

function readCart(): CartLine[] {
  try {
    const saved = localStorage.getItem(CART_KEY);
    return saved ? (JSON.parse(saved) as CartLine[]) : [];
  } catch {
    return [];
  }
}

function mapOrderStatus(status: string): OnlineOrder["status"] {
  switch (status) {
    case "Confirmed":
      return "Confirmed";
    case "Processing":
      return "Packed";
    case "Ready for Pickup":
    case "Shipped":
      return "Out for delivery";
    case "Completed":
      return "Delivered";
    case "Cancelled":
      return "Cancelled";
    default:
      return "Order placed";
  }
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");
  const [cart, setCart] = useState<CartLine[]>(readCart);
  const [orders, setOrders] = useState<OnlineOrder[]>([]);

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      try {
        setProductsLoading(true);
        const result = await fetchProducts();

        if (active) {
          setProducts(result);
          setProductsError("");
        }
      } catch (error) {
        if (active) {
          setProductsError(
            error instanceof Error ? error.message : "Unable to load products."
          );
        }
      } finally {
        if (active) setProductsLoading(false);
      }
    }

    void loadProducts();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function rejectUnauthorizedSession() {
      setCustomer(null);
      setOrders([]);

      await supabase.auth.signOut();
    }

    async function loadCustomer(sessionUserId: string) {
      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, email, phone, address, role")
        .eq("id", sessionUserId)
        .maybeSingle();

      if (!active) return;

      if (error) {
        console.error("Unable to load customer profile:", error.message);
        setCustomer(null);
        setOrders([]);
        return;
      }

      if (!data || data.role !== "Customer") {
        console.warn("Access denied: this account is not a Customer account.");
        await rejectUnauthorizedSession();
        return;
      }

      setCustomer({
        name: data.full_name ?? "",
        email: data.email ?? "",
        phone: data.phone ?? "",
        address: data.address ?? "",
      });
    }

    async function loadSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error || !data.session) {
        setCustomer(null);
        setOrders([]);
        return;
      }

      await loadCustomer(data.session.user.id);
    }

    void loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setCustomer(null);
        setOrders([]);
        return;
      }

      void loadCustomer(session.user.id);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    let active = true;

    async function loadOrders() {
      if (!customer) {
        setOrders([]);
        return;
      }

      const { data, error } = await supabase
        .from("orders")
        .select(`
          id,
          order_number,
          status,
          payment_method,
          shipping_address,
          delivery_location_id,
          delivery_location_name,
          delivery_location_code,
          delivery_fee,
          created_at,
          order_items (
            product_id,
            sku,
            product_name,
            quantity,
            unit_price
          )
        `)
        .order("created_at", { ascending: false });

      if (!active) return;

      if (error) {
        console.error("Unable to load customer orders:", error.message);
        return;
      }

      const mapped: OnlineOrder[] = (data ?? []).map((order) => {
        const subtotal = (order.order_items ?? []).reduce(
          (sum, item) =>
            sum + Number(item.unit_price) * Number(item.quantity),
          0
        );
        const deliveryFee = Number(order.delivery_fee ?? 0);

        return {
          id: String(order.id),
          orderNumber: order.order_number,
          customerName: customer.name,
          customerEmail: customer.email,
          phone: customer.phone,
          address: order.shipping_address ?? "",
          paymentMethod: order.payment_method ?? "Cash on Delivery",
          lines: (order.order_items ?? []).map((item) => ({
            productId: Number(item.product_id),
            sku: item.sku ?? "",
            name: item.product_name ?? "",
            quantity: Number(item.quantity),
            unitPrice: Number(item.unit_price),
          })),
          subtotal,
          deliveryFee,
          deliveryLocationId:
            order.delivery_location_id == null
              ? null
              : Number(order.delivery_location_id),
          deliveryLocationName: order.delivery_location_name ?? "",
          deliveryLocationCode: order.delivery_location_code ?? "",
          total: subtotal + deliveryFee,
          status: mapOrderStatus(order.status),
          createdAt: order.created_at,
        };
      });

      setOrders(mapped);
    }

    void loadOrders();

    return () => {
      active = false;
    };
  }, [customer]);

  async function login(email: string, password: string): Promise<string> {
    if (!email.trim() || !password.trim()) {
      return "Please enter your email address and password.";
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error || !data.user) {
      return error?.message ?? "Unable to sign in. Please try again.";
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profileError || !profile || profile.role !== "Customer") {
      await supabase.auth.signOut();

      return "Access denied. Only Customer accounts can sign in to the Customer portal.";
    }

    return "";
  }

  async function register(input: {
    name: string;
    email: string;
    phone: string;
    address: string;
    password: string;
  }): Promise<string> {
    if (!input.name.trim() || !input.email.trim() || !input.password.trim()) {
      return "Please complete the required fields.";
    }

    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim().toLowerCase(),
      password: input.password,
      options: {
        data: {
          full_name: input.name.trim(),
          phone: input.phone.trim(),
          address: input.address.trim(),
        },
      },
    });

    if (error) return error.message;

    if (!data.session) {
      return "Your account was created. Please check your email to confirm your account before signing in.";
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profileError || !profile || profile.role !== "Customer") {
      await supabase.auth.signOut();

      return "Your account was created, but its Customer profile could not be verified. Please contact the administrator.";
    }

    return "";
  }

  async function updateProfile(fields: {
    name: string;
    phone: string;
    address: string;
  }): Promise<string> {
    const { data: userData } = await supabase.auth.getUser();

    if (!userData.user) return "Please sign in first.";

    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: fields.name.trim(),
        phone: fields.phone.trim(),
        address: fields.address.trim(),
      })
      .eq("id", userData.user.id);

    if (error) return error.message;

    setCustomer((current) =>
      current
        ? {
            ...current,
            name: fields.name.trim(),
            phone: fields.phone.trim(),
            address: fields.address.trim(),
          }
        : current
    );

    return "";
  }

  function updateCustomer(profile: Pick<Customer, "name" | "phone" | "address">) {
    void updateProfile(profile);
  }

  async function logout() {
    await supabase.auth.signOut();
    setCustomer(null);
    setOrders([]);
  }

  function addToCart(product: ShopProduct, quantity = 1) {
    if (product.stock <= 0) return;

    setCart((current) => {
      const existing = current.find(
        (line) => line.product.id === product.id
      );

      const nextQuantity = Math.min(
        product.stock,
        (existing?.quantity ?? 0) + quantity
      );

      return existing
        ? current.map((line) =>
            line.product.id === product.id
              ? { ...line, product, quantity: nextQuantity }
              : line
          )
        : [...current, { product, quantity: Math.min(product.stock, quantity) }];
    });
  }

  function setQuantity(id: number, quantity: number) {
    if (quantity <= 0) {
      setCart((current) =>
        current.filter((line) => line.product.id !== id)
      );
      return;
    }

    const product = products.find((item) => item.id === id);
    if (!product) return;

    setCart((current) =>
      current.map((line) =>
        line.product.id === id
          ? {
              ...line,
              product,
              quantity: Math.min(product.stock, quantity),
            }
          : line
      )
    );
  }

  async function placeOrder(details: OrderDetails): Promise<OnlineOrder> {
    if (!customer || cart.length === 0) {
      throw new Error("Customer and cart are required.");
    }

    const profileMessage = await updateProfile({
      name: customer.name,
      phone: details.phone,
      address: customer.address,
    });

    if (profileMessage) throw new Error(profileMessage);

    const { data, error } = await supabase.rpc("place_online_order", {
      p_items: cart.map(({ product, quantity }) => ({
        product_id: product.id,
        quantity: quantity,
      })),
      p_payment_method: details.paymentMethod ?? "Cash on Delivery",
      p_shipping_address: details.address.trim(),
      p_delivery_location_id: details.deliveryLocationId ?? null,
    });

    if (error) throw new Error(error.message);

    const result = data as {
      success?: boolean;
      order_id?: number;
      order_number?: string;
      total?: number;
      subtotal?: number;
      delivery_fee?: number;
      delivery_location_id?: number | null;
      delivery_location_name?: string | null;
      delivery_location_code?: string | null;
      message?: string;
    };

    if (!result?.success || !result.order_id || !result.order_number) {
      throw new Error(result?.message ?? "The order could not be placed.");
    }

    const order: OnlineOrder = {
      id: String(result.order_id),
      orderNumber: result.order_number,
      customerName: customer.name,
      customerEmail: customer.email,
      phone: details.phone,
      address: details.address,
      paymentMethod: details.paymentMethod ?? "Cash on Delivery",
      lines: cart.map(({ product, quantity }) => ({
        productId: product.id,
        sku: product.sku,
        name: product.name,
        quantity,
        unitPrice: product.price,
      })),
      subtotal: Number(result.subtotal ?? 0),
      deliveryFee: Number(result.delivery_fee ?? 0),
      deliveryLocationId: result.delivery_location_id ?? null,
      deliveryLocationName: result.delivery_location_name ?? undefined,
      deliveryLocationCode: result.delivery_location_code ?? undefined,
      total: Number(result.total ?? 0),
      status: "Order placed",
      createdAt: new Date().toISOString(),
    };

    setOrders((current) => [order, ...current]);
    setCart([]);

    // The order is already saved. A product refresh failure must not
    // make checkout appear unsuccessful or encourage a duplicate order.
    try {
      const refreshedProducts = await fetchProducts();
      setProducts(refreshedProducts);
      setProductsError("");
    } catch (error) {
      setProductsError(
        error instanceof Error
          ? error.message
          : "Unable to refresh products."
      );
    }

    return order;
  }

  const value = useMemo<Store>(
    () => ({
      customer,
      products,
      productsLoading,
      productsError,
      cart,
      login,
      register,
      updateProfile,
      updateCustomer,
      logout,
      addToCart,
      setQuantity,
      placeOrder,
      orders,
    }),
    [customer, products, productsLoading, productsError, cart, orders]
  );

  return (
    <StoreContext.Provider value={value}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const value = useContext(StoreContext);

  if (!value) {
    throw new Error("useStore must be used inside StoreProvider");
  }

  return value;
}

