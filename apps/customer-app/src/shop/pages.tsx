
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  Link,
  NavLink,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
  useParams,
} from "react-router";
import { useStore } from "./store";
import { supabase } from "../lib/supabase";
import type { ShopProduct } from "./products";
import { ProductVisual } from "./ProductVisual";

type CheckoutDeliveryLocation = {
  id: number;
  parent_id: number | null;
  location_level: "province" | "city_municipality" | "barangay";
  admin_type: string;
  name: string;
  psgc_code: string;
  is_active: boolean;
  delivery_enabled: boolean;
  delivery_fee: number | null;
};

const money = (value: number) =>
  `ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â±${value.toLocaleString("en-PH")}`;

const date = (value: string) =>
  new Intl.DateTimeFormat("en-PH", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));

function Icon({
  name,
  size = 21,
}: {
  name: "home" | "search" | "cart" | "orders" | "user" | "menu" | "check";
  size?: number;
}) {
  const paths = {
    home: "M3 11.5 12 4l9 7.5V21h-6v-6H9v6H3z",
    search: "m21 21-4.4-4.4m2.4-5.1a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z",
    cart: "M3 3h2l2.4 11.3a2 2 0 0 0 2 1.7h7.7a2 2 0 0 0 2-1.6L21 7H6m4 13h.01M17 20h.01",
    orders: "M6 3h12v18l-3-2-3 2-3-2-3 2V3Zm3 5h6M9 12h6",
    user: "M20 21a8 8 0 0 0-16 0m8-9a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
    menu: "M4 7h16M4 12h16M4 17h16",
    check: "m5 12 4 4L19 6",
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}

function Button({
  children,
  kind = "primary",
  onClick,
  type = "button",
  disabled,
}: {
  children: ReactNode;
  kind?: "primary" | "secondary" | "quiet";
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  return (
    <button
      className={`button ${kind}`}
      type={type}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

export function Layout() {
  const { cart } = useStore();
  const location = useLocation();

  return (
    <div className="shop-shell">
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      <header className="shop-header">
        <Link to="/" className="brand" aria-label="GFH Home Appliances shop home">
          <span className="brand-mark">GFH</span>
          <span>
            Home Appliances
            <small>Official Store</small>
          </span>
        </Link>

        <form className="header-search" action="/" role="search">
          <Icon name="search" size={18} />
          <input
            name="q"
            aria-label="Search products"
            placeholder="Search appliances and models"
          />
        </form>

        <nav className="desktop-actions" aria-label="Shop actions">
          <Link to="/orders">
            <Icon name="orders" />
            My Orders
          </Link>
          <Link to="/cart">
            <Icon name="cart" />
            Cart{" "}
            {cart.length > 0 && (
              <strong>
                {cart.reduce((sum, line) => sum + line.quantity, 0)}
              </strong>
            )}
          </Link>
          <Link to="/account">
            <Icon name="user" />
            Account
          </Link>
        </nav>
      </header>

      {location.pathname !== "/" && (
        <div className="home-return">
          <Link to="/" aria-label="Back to customer home">
            <Icon name="home" size={18} />
            Back to Home
          </Link>
        </div>
      )}

      <main id="main">
        <Outlet />
      </main>

      <nav className="mobile-nav" aria-label="Primary">
        {[
          ["/", "home", "Home"],
          ["/orders", "orders", "Orders"],
          ["/cart", "cart", "Cart"],
          ["/account", "user", "Account"],
        ].map(([to, icon, label]) => (
          <NavLink key={to} to={to}>
            <Icon name={icon as Parameters<typeof Icon>[0]["name"]} />
            <span>{label}</span>
            {to === "/cart" && cart.length > 0 && <b>{cart.length}</b>}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

function ProductCard({ product }: { product: ShopProduct }) {
  const { addToCart } = useStore();

  return (
    <article className="product-card">
      <Link to={`/product/${product.id}`} className="product-link">
        <ProductVisual product={product} />
        <div className="product-copy">
          <span className="eyebrow">{product.category}</span>
          <h3>{product.name}</h3>
          <small>Model: {product.model || "Not specified"}</small>
          <strong className="price">{money(product.price)}</strong>
          <small>
            {product.stock} available
          </small>
        </div>
      </Link>

      <button
        className="quick-cart"
        onClick={() => addToCart(product)}
        disabled={product.stock <= 0}
        aria-label={`Add ${product.name} to cart`}
      >
        <Icon name="cart" size={18} />
        {product.stock > 0 ? "Add" : "Out of stock"}
      </button>
    </article>
  );
}

export function HomePage() {
  const query = new URLSearchParams(useLocation().search).get("q") ?? "";
  const { products, productsLoading, productsError } = useStore();

  const [category, setCategory] = useState("All");
  const [spec, setSpec] = useState("All");

  const categories = useMemo(
    () => ["All", ...new Set(products.map((product) => product.category))],
    [products]
  );

  const specifications = useMemo(() => {
    const options = new Map<string, { label: string; count: number }>();

    products.forEach((product) => {
      [
        [`capacity:${product.capacity}`, product.capacity],
        [`energy:${product.energyRating}`, product.energyRating],
      ].forEach(([value, label]) => {
        if (!label) return;

        const current = options.get(value);
        options.set(value, {
          label,
          count: (current?.count ?? 0) + 1,
        });
      });
    });

    return [...options.entries()].map(([value, option]) => ({
      value,
      ...option,
    }));
  }, [products]);

  const filteredProducts = useMemo(
    () =>
      products.filter(
        (product) =>
          (!query ||
            `${product.name} ${product.model} ${product.sku} ${product.category}`
              .toLowerCase()
              .includes(query.toLowerCase())) &&
          (category === "All" || product.category === category) &&
          (spec === "All" ||
            `capacity:${product.capacity}` === spec ||
            `energy:${product.energyRating}` === spec)
      ),
    [products, query, category, spec]
  );

  return (
    <>
      <section className="hero">
        <div>
          <span className="hero-kicker">
            GFH HOME APPLIANCES OFFICIAL STORE
          </span>
          <h1>Better living, delivered to your door.</h1>
          <p>
            Energy-smart appliances, nationwide delivery and authorised GFH
            warranty.
          </p>
          <a href="#catalog" className="button primary">
            Shop appliances
          </a>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-orbit" />
          <span>
            Authorised
            <br />
            GFH
            <br />
            warranty
          </span>
        </div>
      </section>

      <section className="trust-strip" aria-label="Store benefits">
        <span>
          <b>Authorised warranty</b>
          Service support
        </span>
        <span>
          <b>Simple checkout</b>
          Review before placing your order
        </span>
        <span>
          <b>Updated product stock</b>
          Stock from the GFH database
        </span>
      </section>

      <section className="catalog-section" id="catalog">
        <div className="section-heading">
          <div>
            <span className="eyebrow">FIND YOUR APPLIANCE</span>
            <h2>
              {query ? `Results for "${query}"` : "Popular for Filipino homes"}
            </h2>
          </div>
          <span>{filteredProducts.length} products</span>
        </div>

        <div className="filters" aria-label="Product filters">
          <label>
            Category
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              {categories.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>

          <label>
            Specification
            <select
              value={spec}
              onChange={(event) => setSpec(event.target.value)}
            >
              <option value="All">All specifications</option>
              {specifications.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label} ({option.count})
                </option>
              ))}
            </select>
          </label>
        </div>

        {productsLoading ? (
          <p>Loading products from GFH...</p>
        ) : productsError ? (
          <div className="empty-state">
            <h2>Unable to load products</h2>
            <p>{productsError}</p>
          </div>
        ) : filteredProducts.length ? (
          <div className="product-grid">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <Empty
            title="No appliances found"
            body="Try changing your search or filters."
          />
        )}
      </section>
    </>
  );
}

export function ProductPage() {
  const { productId } = useParams();
  const { products, productsLoading, addToCart } = useStore();
  const [quantity, setQuantity] = useState(1);

  const product = products.find((item) => item.id === Number(productId));

  if (productsLoading) {
    return <div className="page-wrap">Loading product...</div>;
  }

  if (!product) return <NotFoundPage />;

  return (
    <div className="page-wrap">
      <section className="product-detail">
        <ProductVisual product={product} />

        <div className="detail-copy">
          <span className="eyebrow">
            {product.category} Ãƒâ€šÃ‚Â· {product.sku}
          </span>
          <h1>{product.name}</h1>

          <div className="detail-price">{money(product.price)}</div>

          <p>{product.description}</p>

          <dl className="spec-grid">
            <div>
              <dt>Model</dt>
              <dd>{product.model || "Not specified"}</dd>
            </div>
            <div>
              <dt>Capacity</dt>
              <dd>{product.capacity || "Not specified"}</dd>
            </div>
            <div>
              <dt>Power</dt>
              <dd>{product.wattage || "Not specified"}</dd>
            </div>
            <div>
              <dt>Voltage</dt>
              <dd>{product.voltage || "Not specified"}</dd>
            </div>
            <div>
              <dt>Energy rating</dt>
              <dd>{product.energyRating || "Not specified"}</dd>
            </div>
            <div>
              <dt>Stock</dt>
              <dd>{product.stock} units</dd>
            </div>
          </dl>

          <div className="buy-row">
            <label>
              Qty
              <input
                type="number"
                min="1"
                max={product.stock}
                value={quantity}
                disabled={product.stock <= 0}
                onChange={(event) =>
                  setQuantity(
                    Math.max(
                      1,
                      Math.min(
                        product.stock,
                        event.target.valueAsNumber || 1
                      )
                    )
                  )
                }
              />
            </label>

            <Button
              disabled={product.stock <= 0}
              onClick={() => addToCart(product, quantity)}
            >
              <Icon name="cart" size={18} />
              Add to cart
            </Button>
          </div>
        </div>
      </section>

      <section className="detail-panels">
        <article>
          <h2>Warranty</h2>
          <p>
            {product.warrantyMonths > 0
              ? `${product.warrantyMonths} months`
              : "Warranty period not specified"}
          </p>
          <p>{product.warrantyTerms}</p>
        </article>

        <article>
          <h2>Power and energy</h2>
          <p>{product.wattage || "Not specified"}</p>
          <p>{product.voltage || "Not specified"}</p>
          <p>{product.energyRating || "Not specified"}</p>
        </article>
      </section>
    </div>
  );
}

export function CartPage() {
  const { cart, setQuantity } = useStore();

  const total = cart.reduce(
    (sum, line) => sum + line.product.price * line.quantity,
    0
  );

  if (!cart.length) {
    return (
      <Empty
        title="Your cart is empty"
        body="Explore reliable appliances for every room."
        action={
          <Link className="button primary" to="/">
            Shop appliances
          </Link>
        }
      />
    );
  }

  return (
    <div className="page-wrap narrow">
      <div className="page-title">
        <h1>Your cart</h1>
        <span>{cart.length} item types</span>
      </div>

      <div className="checkout-layout">
        <section className="line-list">
          {cart.map((line) => (
            <article className="cart-line" key={line.product.id}>
              <ProductVisual product={line.product} compact />

              <div>
                <Link to={`/product/${line.product.id}`}>
                  {line.product.name}
                </Link>
                <small>{line.product.sku}</small>
                <strong>{money(line.product.price)}</strong>
                <small>{line.product.stock} available</small>
              </div>

              <label>
                Quantity
                <input
                  type="number"
                  min="0"
                  max={line.product.stock}
                  value={line.quantity}
                  onChange={(event) =>
                    setQuantity(
                      line.product.id,
                      event.target.valueAsNumber || 0
                    )
                  }
                />
              </label>

              <b>{money(line.product.price * line.quantity)}</b>
            </article>
          ))}
        </section>

        <aside className="order-summary">
          <h2>Order summary</h2>
          <p>
            <span>Subtotal</span>
            <b>{money(total)}</b>
          </p>
          <p>
            <span>Delivery</span>
            <b>Calculated at checkout</b>
          </p>
          <hr />
          <p className="summary-total">
            <span>Total</span>
            <b>{money(total)}</b>
          </p>
          <Link className="button primary full" to="/checkout">
            Proceed to checkout
          </Link>
        </aside>
      </div>
    </div>
  );
}

export function CheckoutPage() {
  const { customer, cart, placeOrder } = useStore();
  const navigate = useNavigate();

  const [phone, setPhone] = useState(customer?.phone ?? "");
  const [address, setAddress] = useState(customer?.address ?? "");
  const [paymentMethod, setPaymentMethod] = useState<
    "Cash on Delivery" | "Cash on Pickup"
  >("Cash on Delivery");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [locations, setLocations] = useState<CheckoutDeliveryLocation[]>([]);
  const [locationsLoading, setLocationsLoading] = useState(true);
  const [locationsError, setLocationsError] = useState("");
  const [selectedAreaId, setSelectedAreaId] = useState("");
  const [selectedCityId, setSelectedCityId] = useState("");
  const [selectedBarangayId, setSelectedBarangayId] = useState("");

  useEffect(() => {
    let active = true;

    async function loadLocations() {
      setLocationsLoading(true);
      setLocationsError("");

      const { data, error: loadError } = await supabase
        .from("delivery_locations")
        .select(
          "id, parent_id, location_level, admin_type, name, psgc_code, is_active, delivery_enabled, delivery_fee"
        )
        .eq("is_active", true)
        .order("sort_order")
        .order("name");

      if (!active) return;

      if (loadError) {
        setLocationsError(loadError.message);
      } else {
        setLocations(
          (data ?? []).map((row) => ({
            ...row,
            id: Number(row.id),
            parent_id: row.parent_id === null ? null : Number(row.parent_id),
            delivery_fee:
              row.delivery_fee === null ? null : Number(row.delivery_fee),
          })) as CheckoutDeliveryLocation[]
        );
      }

      setLocationsLoading(false);
    }

    void loadLocations();

    return () => {
      active = false;
    };
  }, []);

  const rootAreas = locations.filter(
    (location) =>
      location.parent_id === null &&
      (location.location_level === "province" ||
        (location.location_level === "city_municipality" &&
          location.admin_type === "highly_urbanized_city"))
  );

  const selectedArea = rootAreas.find(
    (location) => String(location.id) === selectedAreaId
  );

  const cityOptions = selectedArea
    ? selectedArea.admin_type === "highly_urbanized_city"
      ? [selectedArea]
      : locations.filter(
          (location) =>
            location.location_level === "city_municipality" &&
            location.parent_id === selectedArea.id
        )
    : [];

  const selectedCity = cityOptions.find(
    (location) => String(location.id) === selectedCityId
  );

  const barangayOptions = selectedCity
    ? locations.filter(
        (location) =>
          location.location_level === "barangay" &&
          location.parent_id === selectedCity.id &&
          location.delivery_enabled &&
          location.delivery_fee !== null
      )
    : [];

  const selectedBarangay = barangayOptions.find(
    (location) => String(location.id) === selectedBarangayId
  );

  if (!customer) {
    return <Navigate to="/login" state={{ from: "/checkout" }} replace />;
  }

  if (!cart.length) return <Navigate to="/cart" replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");

    if (paymentMethod === "Cash on Delivery") {
      if (locationsLoading) {
        setError("Please wait while delivery locations are loading.");
        return;
      }

      if (locationsError) {
        setError("Delivery locations could not be loaded. Please try again.");
        return;
      }

      if (!selectedArea) {
        setError("Please select your province or independent city.");
        return;
      }

      if (!selectedCity) {
        setError("Please select your city or municipality.");
        return;
      }

      if (!selectedBarangay) {
        setError("Please select an enabled delivery barangay. If none is available, choose Cash on Pickup.");
        return;
      }

      if (!address.trim()) {
        setError("Please enter your complete delivery address.");
        return;
      }
    }

    if (!phone.trim()) {
      setError("Please enter your mobile number.");
      return;
    }

    setBusy(true);

    try {
      const order = await placeOrder({
        phone,
        address,
        paymentMethod,
        deliveryLocationId:
          paymentMethod === "Cash on Delivery"
            ? selectedBarangay?.id ?? null
            : null,
      });

      navigate(`/order/${order.orderNumber}`);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to place your order."
      );
    } finally {
      setBusy(false);
    }
  }

  const total = cart.reduce(
    (sum, line) => sum + line.product.price * line.quantity,
    0
  );

  const deliveryFee =
    paymentMethod === "Cash on Delivery"
      ? selectedBarangay?.delivery_fee ?? 0
      : 0;

  const grandTotal = total + deliveryFee;

  return (
    <div className="page-wrap narrow">
      <div className="page-title">
        <h1>Checkout</h1>
        <span>Confirm order</span>
      </div>

      <form className="checkout-layout" onSubmit={submit}>
        <section className="checkout-form">
          <fieldset>
            <legend>Delivery details</legend>

            <label>
              Recipient
              <input value={customer.name} disabled />
            </label>

            <label>
              Mobile number
              <input
                required
                inputMode="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
              />
            </label>

            <label>
              Complete Philippine address
              <textarea
                required={paymentMethod === "Cash on Delivery"}
                rows={3}
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="House/unit, street, barangay, city, province, postal code"
              />
            </label>

            {paymentMethod === "Cash on Delivery" && (
              <>
                <label>
                  Province / Independent City
                  <select
                    required
                    value={selectedAreaId}
                    onChange={(event) => {
                      const value = event.target.value;
                      const area = rootAreas.find(
                        (item) => String(item.id) === value
                      );
                      setSelectedAreaId(value);
                      setSelectedCityId(
                        area?.admin_type === "highly_urbanized_city"
                          ? String(area.id)
                          : ""
                      );
                      setSelectedBarangayId("");
                    }}
                    disabled={locationsLoading || !!locationsError}
                  >
                    <option value="">Select province or city</option>
                    {rootAreas.map((area) => (
                      <option key={area.id} value={area.id}>
                        {area.name}
                        {area.admin_type === "highly_urbanized_city"
                          ? " (Independent City)"
                          : ""}
                      </option>
                    ))}
                  </select>
                </label>

                {selectedArea?.admin_type !== "highly_urbanized_city" &&
                  selectedArea && (
                    <label>
                      City / Municipality
                      <select
                        required
                        value={selectedCityId}
                        onChange={(event) => {
                          setSelectedCityId(event.target.value);
                          setSelectedBarangayId("");
                        }}
                      >
                        <option value="">Select city or municipality</option>
                        {cityOptions.map((city) => (
                          <option key={city.id} value={city.id}>
                            {city.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                {selectedCity && (
                  <label>
                    Barangay (delivery area)
                    <select
                      required
                      value={selectedBarangayId}
                      onChange={(event) =>
                        setSelectedBarangayId(event.target.value)
                      }
                    >
                      <option value="">Select enabled barangay</option>
                      {barangayOptions.map((barangay) => (
                        <option key={barangay.id} value={barangay.id}>
                          {barangay.name} - {money(barangay.delivery_fee ?? 0)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {locationsLoading && <p>Loading delivery locations...</p>}

                {locationsError && (
                  <p className="form-error" role="alert">
                    Unable to load delivery locations: {locationsError}
                  </p>
                )}

                {!locationsLoading &&
                  !locationsError &&
                  selectedCity &&
                  barangayOptions.length === 0 && (
                    <p role="status">
                      Delivery is not yet available in this city or
                      municipality. Please contact the store or choose Cash
                      on Pickup.
                    </p>
                  )}
              </>
            )}
          </fieldset>

          <fieldset>
            <legend>Payment method</legend>

            <label>
              <input
                type="radio"
                name="paymentMethod"
                value="Cash on Delivery"
                checked={paymentMethod === "Cash on Delivery"}
                onChange={() => setPaymentMethod("Cash on Delivery")}
              />
              Cash on Delivery
            </label>

            <label>
              <input
                type="radio"
                name="paymentMethod"
                value="Cash on Pickup"
                checked={paymentMethod === "Cash on Pickup"}
                onChange={() => setPaymentMethod("Cash on Pickup")}
              />
              Cash on Pickup
            </label>
          </fieldset>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </section>

        <aside className="order-summary">
          <h2>Review order</h2>

          {cart.map((line) => (
            <p key={line.product.id}>
              <span>
                {line.quantity}ÃƒÆ’Ã¢â‚¬â€ {line.product.name}
              </span>
              <b>{money(line.product.price * line.quantity)}</b>
            </p>
          ))}

          <hr />

          <p>
            <span>Product subtotal</span>
            <b>{money(total)}</b>
          </p>

          <p>
            <span>Delivery fee</span>
            <b>{money(deliveryFee)}</b>
          </p>

          {paymentMethod === "Cash on Delivery" && selectedBarangay && (
            <p>
              <span>Delivery to</span>
              <b>{selectedBarangay.name}</b>
            </p>
          )}

          <p className="summary-total">
            <span>Total</span>
            <b>{money(grandTotal)}</b>
          </p>

          <Button type="submit" disabled={busy}>
            {busy ? "Placing order..." : "Place order"}
          </Button>

          <small>
            By placing this order, you confirm the details above.
          </small>
        </aside>
      </form>
    </div>
  );
}

export function OrderSuccessPage() {
  const { orderNumber } = useParams();
  const order = useStore().orders.find(
    (item) => item.orderNumber === orderNumber
  );

  if (!order) return <NotFoundPage />;

  return (
    <div className="success-card">
      <span className="success-icon">
        <Icon name="check" size={32} />
      </span>
      <span className="eyebrow">ORDER PLACED</span>
      <h1>Thank you, {order.customerName.split(" ")[0]}.</h1>
      <p>
        Your order <b>{order.orderNumber}</b> was placed on{" "}
        {date(order.createdAt)}.
      </p>
      <div>
        <span>Total</span>
        <b>{money(order.total)}</b>
      </div>
      <Link className="button primary" to={`/receipt/${order.orderNumber}`}>
        View receipt
      </Link>
      <Link className="button secondary" to="/orders">
        View my orders
      </Link>
      <Link className="button quiet" to="/">
        Continue shopping
      </Link>
    </div>
  );
}

export function OrderHistoryPage() {
  const { customer, orders } = useStore();

  if (!customer) return <AuthPrompt title="Sign in to view your orders" />;

  return (
    <div className="page-wrap narrow">
      <div className="page-title">
        <h1>My Orders</h1>
        <span>
          {orders.length} order{orders.length === 1 ? "" : "s"}
        </span>
      </div>

      {orders.length ? (
        <div className="order-history">
          {orders.map((order) => (
            <article className="history-card" key={order.id}>
              <div>
                <span className="eyebrow">{order.orderNumber}</span>
                <h2>{order.lines.map((line) => line.name).join(", ")}</h2>
                <p>Ordered {date(order.createdAt)}</p>
              </div>

              <div>
                <span className="order-status">{order.status}</span>
                <strong>{money(order.total)}</strong>
                <Link
                  className="receipt-link"
                  to={`/receipt/${order.orderNumber}`}
                >
                  View receipt
                </Link>
              </div>

              <ul>
                {order.lines.map((line) => (
                  <li key={line.sku}>
                    {line.quantity} ÃƒÆ’Ã¢â‚¬â€ {line.name}
                    <span>{money(line.quantity * line.unitPrice)}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      ) : (
        <Empty
          title="No orders yet"
          body="Your online orders will appear here after checkout."
          action={
            <Link className="button primary" to="/">
              Shop appliances
            </Link>
          }
        />
      )}
    </div>
  );
}

export function ReceiptPage() {
  const { orderNumber } = useParams();
  const order = useStore().orders.find(
    (item) => item.orderNumber === orderNumber
  );

  if (!order) return <NotFoundPage />;

  return (
    <div className="receipt-page">
      <div className="receipt-actions">
        <Link className="button secondary" to="/orders">
          Back to My Orders
        </Link>
        <Button onClick={() => window.print()}>Print receipt</Button>
      </div>

      <article className="receipt">
        <header>
          <div>
            <span className="receipt-logo">GFH</span>
            <div>
              <h1>GFH Home Appliances</h1>
              <p>Official Store Ãƒâ€šÃ‚Â· Sales Receipt</p>
            </div>
          </div>

          <div>
            <span>Receipt number</span>
            <strong>{order.orderNumber}</strong>
            <span>Order date</span>
            <strong>{date(order.createdAt)}</strong>
          </div>
        </header>

        <section className="receipt-details">
          <div>
            <h2>Customer</h2>
            <p>{order.customerName}</p>
            <p>{order.customerEmail}</p>
            <p>{order.phone || "No phone provided"}</p>
          </div>

          <div>
            <h2>Delivery address</h2>
            <p>{order.address || "Cash on Pickup"}</p>
            <p>Status: {order.status}</p>
            <p>Payment: {order.paymentMethod}</p>
          </div>
        </section>

        <div className="receipt-lines">
          <div className="receipt-row receipt-head">
            <span>Item</span>
            <span>Qty</span>
            <span>Unit price</span>
            <span>Amount</span>
          </div>

          {order.lines.map((line) => (
            <div className="receipt-row" key={line.sku}>
              <span>
                <b>{line.name}</b>
                <small>{line.sku}</small>
              </span>
              <span>{line.quantity}</span>
              <span>{money(line.unitPrice)}</span>
              <span>{money(line.quantity * line.unitPrice)}</span>
            </div>
          ))}
        </div>

        <footer>
          <div>
            <span>Product subtotal</span>
            <strong>{money(order.subtotal ?? order.total)}</strong>
            <span>Delivery location</span>
            <strong>{order.deliveryLocationName || "Cash on Pickup / Not applicable"}</strong>
            <span>Delivery fee</span>
            <strong>{money(order.deliveryFee ?? 0)}</strong>
            <span className="receipt-total">Total</span>
            <strong className="receipt-total">{money(order.total)}</strong>
          </div>
          <p>
            This receipt confirms your online order with GFH Home Appliances.
            Keep it for warranty and service reference.
          </p>
        </footer>
      </article>
    </div>
  );
}

export function AccountPage() {
  const { customer, logout, orders, updateProfile } = useStore();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
  });

  if (!customer) return <AuthPrompt title="Your GFH account" />;

  function startEdit() {
    setForm({
      name: customer?.name ?? "",
      phone: customer?.phone ?? "",
      address: customer?.address ?? "",
    });
    setMessage("");
    setEditing(true);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);

    const error = await updateProfile({
      name: form.name.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
    });

    setSaving(false);

    if (error) return setMessage(error);

    setEditing(false);
    setMessage("Profile updated.");
  }

  return (
    <div className="page-wrap narrow">
      <div className="account-card">
        <div className="account-avatar">
          {customer.name
            .split(" ")
            .map((word) => word[0])
            .slice(0, 2)
            .join("")}
        </div>

        <div>
          <span className="eyebrow">CUSTOMER ACCOUNT</span>
          <h1>{customer.name}</h1>
          <p>{customer.email}</p>
        </div>

        <Button kind="secondary" onClick={logout}>
          Sign out
        </Button>
      </div>

      <div className="account-grid">
        <article>
          <h2>Delivery profile</h2>

          {editing ? (
            <form onSubmit={save}>
              <label>
                Full name
                <input
                  required
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                />
              </label>

              <label>
                Mobile number
                <input
                  required
                  inputMode="tel"
                  value={form.phone}
                  onChange={(event) =>
                    setForm({ ...form, phone: event.target.value })
                  }
                />
              </label>

              <label>
                Delivery address
                <textarea
                  required
                  rows={3}
                  value={form.address}
                  onChange={(event) =>
                    setForm({ ...form, address: event.target.value })
                  }
                />
              </label>

              {message && (
                <p className="form-error" role="alert">
                  {message}
                </p>
              )}

              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save changes"}
              </Button>

              <Button
                kind="secondary"
                onClick={() => setEditing(false)}
              >
                Cancel
              </Button>
            </form>
          ) : (
            <>
              <p>{customer.phone || "No saved phone number"}</p>
              <p>{customer.address || "No saved address"}</p>

              {message && <p>{message}</p>}

              <Button kind="secondary" onClick={startEdit}>
                Edit profile
              </Button>
            </>
          )}
        </article>

        <article>
          <h2>Order history</h2>
          <strong>{orders.length}</strong>
          <p>online orders on this account</p>
          <Link className="account-link" to="/orders">
            View my orders
          </Link>
        </article>
      </div>
    </div>
  );
}

function AuthPrompt({ title }: { title: string }) {
  return (
    <div className="auth-prompt">
      <Icon name="user" size={34} />
      <h1>{title}</h1>
      <p>Access your orders and saved delivery details.</p>
      <Link className="button primary" to="/login">
        Sign in
      </Link>
      <Link className="button secondary" to="/register">
        Create account
      </Link>
    </div>
  );
}

export function LoginPage() {
  const { customer, login } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (customer) return <Navigate to="/account" replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);

    const message = await login(email, password);

    setBusy(false);

    if (message) return setError(message);

    navigate(
      (location.state as { from?: string } | null)?.from ?? "/account"
    );
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your GFH Home Appliances account."
    >
      <form onSubmit={submit}>
        <label>
          Email address
          <input
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>

        <label>
          Password
          <input
            required
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <Button type="submit" disabled={busy}>
          {busy ? "Signing in..." : "Sign in"}
        </Button>

        <Link to="/forgot-password">Forgot password?</Link>

        <p>
          New to GFH? <Link to="/register">Create an account</Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { customer, register } = useStore();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    password: "",
  });

  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  if (customer) return <Navigate to="/account" replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);

    const result = await register({
      name: form.name,
      email: form.email,
      phone: form.phone,
      address: form.address,
      password: form.password,
    });

    setBusy(false);

    if (result) return setMessage(result);

    navigate("/account");
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Faster checkout and saved delivery details."
    >
      <form onSubmit={submit}>
        {[
          ["Full name", "name"],
          ["Email address", "email"],
          ["Mobile number", "phone"],
          ["Delivery address", "address"],
          ["Password", "password"],
        ].map(([label, key]) => (
          <label key={key}>
            {label}
            <input
              required
              type={
                key === "email"
                  ? "email"
                  : key === "password"
                    ? "password"
                    : "text"
              }
              autoComplete={key}
              value={form[key as keyof typeof form]}
              onChange={(event) =>
                setForm({ ...form, [key]: event.target.value })
              }
            />
          </label>
        ))}

        {message && (
          <p className="form-error" role="alert">
            {message}
          </p>
        )}

        <Button type="submit" disabled={busy}>
          {busy ? "Creating..." : "Create account"}
        </Button>

        <p>
          Already registered? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function ForgotPage() {
  const [sent, setSent] = useState(false);

  return (
    <AuthShell
      title="Reset your password"
      subtitle="WeÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ll send reset instructions if the address matches an account."
    >
      {sent ? (
        <div className="reset-sent">
          <Icon name="check" size={28} />
          <h2>Check your inbox</h2>
          <p>
            If an account exists, reset instructions are on the way.
          </p>
          <Link to="/login">Return to sign in</Link>
        </div>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setSent(true);
          }}
        >
          <label>
            Email address
            <input required type="email" autoComplete="email" />
          </label>
          <Button type="submit">Send reset instructions</Button>
          <Link to="/login">Back to sign in</Link>
        </form>
      )}
    </AuthShell>
  );
}

function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="auth-page">
      <section>
        <Link to="/" className="brand">
          <span className="brand-mark">GFH</span>
          <span>
            Home Appliances
            <small>Official Store</small>
          </span>
        </Link>

        <div>
          <span className="eyebrow">SECURE CUSTOMER ACCESS</span>
          <h1>{title}</h1>
          <p>{subtitle}</p>
          {children}
        </div>
      </section>

      <aside>
        <span>Built for everyday Filipino homes.</span>
        <h2>
          Shop confidently with authorised warranty and nationwide support.
        </h2>
      </aside>
    </div>
  );
}

function Empty({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span>
        <Icon name="menu" size={28} />
      </span>
      <h2>{title}</h2>
      <p>{body}</p>
      {action}
    </div>
  );
}

export function NotFoundPage() {
  return (
    <Empty
      title="Page not found"
      body="The page may have moved or is no longer available."
      action={
        <Link className="button primary" to="/">
          Return home
        </Link>
      }
    />
  );
}

