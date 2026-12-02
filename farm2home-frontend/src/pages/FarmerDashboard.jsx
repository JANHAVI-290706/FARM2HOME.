
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  User,
  LogOut,
  Menu,
  X,
  Leaf,
  IndianRupee,
  Clock,
  Plus,
  Pencil,
  Trash2,
  ArrowRight,
} from "lucide-react";

import Navbar from "../components/Navbar";
import farmerService from "../services/farmerService";
import "../styles/FarmerDashboard.css";

function FarmerDashboard() {
  const navigate = useNavigate();

  const initialFarmer = {
    name: "",
    owner: "",
    email: "",
    phone: "",
    address: "",
  };

  const emptyProductForm = {
    name: "",
    category: "Vegetables",
    price: "",
    stock: "",
    unit: "kg",
    description: "",
    image: "",
  };

  const [farmer, setFarmer] = useState(initialFarmer);
  const [savedFarmer, setSavedFarmer] = useState(initialFarmer);

  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);

  const [statistics, setStatistics] = useState({
    totalProducts: 0,
    totalOrders: 0,
    pendingOrders: 0,
    totalRevenue: 0,
  });

  const [productForm, setProductForm] = useState(emptyProductForm);
  const [editingProductId, setEditingProductId] = useState(null);
  const [showProductForm, setShowProductForm] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // ==========================================
  // LOAD FARMER DATA
  // ==========================================

  const loadFarmerData = async () => {
    try {
      setLoading(true);
      setError("");

      const [
        dashboardResponse,
        profileResponse,
        productsResponse,
        ordersResponse,
      ] = await Promise.all([
        farmerService.getDashboard(),
        farmerService.getProfile(),
        farmerService.getProducts(),
        farmerService.getOrders(),
      ]);

      const profile = profileResponse.profile || initialFarmer;

      setFarmer(profile);
      setSavedFarmer(profile);
      setProducts(productsResponse.products || []);
      setOrders(ordersResponse.orders || []);

      setStatistics(
        dashboardResponse.statistics || {
          totalProducts: 0,
          totalOrders: 0,
          pendingOrders: 0,
          totalRevenue: 0,
        }
      );
    } catch (err) {
      setError(err.message || "Unable to load farmer dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFarmerData();
  }, []);

  // ==========================================
  // DASHBOARD VALUES
  // ==========================================

  const totalSales = statistics.totalRevenue;
  const pendingOrders = statistics.pendingOrders;

  const menuItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "products", label: "My Products", icon: Package },
    { id: "orders", label: "Manage Orders", icon: ShoppingBag },
    { id: "profile", label: "My Profile", icon: User },
  ];

  const handleLogout = () => {
    localStorage.removeItem("farm2home_token");
    localStorage.removeItem("farm2home_user");
    navigate("/login");
  };

  // ==========================================
  // PRODUCT FORM
  // ==========================================

  const resetProductForm = () => {
    setProductForm({ ...emptyProductForm });
    setEditingProductId(null);
    setShowProductForm(false);
  };

  // IMAGE SELECTION AND VALIDATION

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Image size must be 2 MB or less.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setProductForm((previous) => ({
        ...previous,
        image: reader.result,
      }));

      setError("");
    };

    reader.onerror = () => {
      setError("Unable to read the selected image.");
    };

    reader.readAsDataURL(file);
  };

  // ADD OR UPDATE PRODUCT

  const handleProductSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setMessage("");
      setError("");

      const productData = {
        ...productForm,
        price: Number(productForm.price),
        stock: Number(productForm.stock),
      };

      if (editingProductId !== null) {
        await farmerService.updateProduct(
          editingProductId,
          productData
        );

        setMessage("Product updated successfully!");
      } else {
        await farmerService.addProduct(productData);

        setMessage("Product added successfully!");
      }

      resetProductForm();

      const [productsResponse, dashboardResponse] =
        await Promise.all([
          farmerService.getProducts(),
          farmerService.getDashboard(),
        ]);

      setProducts(productsResponse.products || []);

      setStatistics(
        dashboardResponse.statistics || statistics
      );
    } catch (err) {
      setError(err.message || "Unable to save product.");
    } finally {
      setSaving(false);
    }
  };

  // EDIT PRODUCT

  const handleEditProduct = (product) => {
    setProductForm({
      name: product.name,
      category: product.category,
      price: String(product.price),
      stock: String(product.stock),
      unit: product.unit,
      description: product.description || "",
      image: product.image || "",
    });

    setEditingProductId(product.id);
    setShowProductForm(true);
    setMessage("");
    setError("");
  };

  // DELETE PRODUCT

  const handleDeleteProduct = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this product?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setMessage("");

      await farmerService.deleteProduct(id);

      const [productsResponse, dashboardResponse] =
        await Promise.all([
          farmerService.getProducts(),
          farmerService.getDashboard(),
        ]);

      setProducts(productsResponse.products || []);

      setStatistics(
        dashboardResponse.statistics || statistics
      );

      setMessage("Product deleted successfully!");
    } catch (err) {
      setError(err.message || "Unable to delete product.");
    }
  };

  // ==========================================
  // UPDATE ORDER STATUS
  // ==========================================

  const handleOrderStatus = async (id, status) => {
    try {
      setError("");
      setMessage("");

      await farmerService.updateOrderStatus(id, status);

      const [ordersResponse, dashboardResponse] =
        await Promise.all([
          farmerService.getOrders(),
          farmerService.getDashboard(),
        ]);

      setOrders(ordersResponse.orders || []);

      setStatistics(
        dashboardResponse.statistics || statistics
      );

      setMessage("Order status updated successfully!");
    } catch (err) {
      setError(err.message || "Unable to update order status.");
    }
  };

  // ==========================================
  // UPDATE FARMER PROFILE
  // ==========================================

  const handleProfileSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await farmerService.updateProfile(farmer);
      const updatedProfile = response.profile || farmer;

      setFarmer(updatedProfile);
      setSavedFarmer(updatedProfile);

      setIsEditingProfile(false);
      setMessage("Farmer profile updated successfully!");
    } catch (err) {
      setError(err.message || "Unable to update farmer profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleProfileCancel = () => {
    setFarmer(savedFarmer);
    setIsEditingProfile(false);
    setMessage("");
    setError("");
  };

  // ==========================================
  // CONTENT
  // ==========================================

  const renderContent = () => {
    switch (activeTab) {

      // ======================================
      // PRODUCTS
      // ======================================

      case "products":
        return (
          <section className="farmer-card">

            <div className="farmer-section-heading">
              <div>
                <h2>My Products</h2>
                <p>Manage your farm products and inventory.</p>
              </div>

              <button
                className="farmer-primary-btn"
                onClick={() => {
                  resetProductForm();
                  setShowProductForm(true);
                  setMessage("");
                  setError("");
                }}
              >
                <Plus size={17} /> Add Product
              </button>
            </div>

            {message && (
              <div className="farmer-success-message">
                {message}
              </div>
            )}

            {error && (
              <div className="profile-error-message">
                {error}
              </div>
            )}

            {showProductForm && (
              <form
                className="farmer-product-form"
                onSubmit={handleProductSubmit}
              >
                <h3>
                  {editingProductId !== null
                    ? "Edit Product"
                    : "Add New Product"}
                </h3>

                <div className="farmer-form-grid">

                  <label>
                    Product Name
                    <input
                      value={productForm.name}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          name: e.target.value,
                        })
                      }
                      required
                    />
                  </label>

                  <label>
                    Category
                    <select
                      value={productForm.category}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          category: e.target.value,
                        })
                      }
                    >
                      <option>Vegetables</option>
                      <option>Fruits</option>
                      <option>Dairy</option>
                      <option>Grains</option>
                      <option>Other</option>
                    </select>
                  </label>

                  <label>
                    Price (₹)
                    <input
                      type="number"
                      min="1"
                      value={productForm.price}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          price: e.target.value,
                        })
                      }
                      required
                    />
                  </label>

                  <label>
                    Stock Quantity
                    <input
                      type="number"
                      min="0"
                      value={productForm.stock}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          stock: e.target.value,
                        })
                      }
                      required
                    />
                  </label>

                  <label>
                    Unit
                    <select
                      value={productForm.unit}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          unit: e.target.value,
                        })
                      }
                    >
                      <option value="kg">Kilogram</option>
                      <option value="bunch">Bunch</option>
                      <option value="litre">Litre</option>
                      <option value="dozen">Dozen</option>
                      <option value="box">Box</option>
                    </select>
                  </label>

                  <label>
                    Description
                    <input
                      value={productForm.description}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          description: e.target.value,
                        })
                      }
                      placeholder="Product description"
                    />
                  </label>

                  {/* PRODUCT IMAGE UPLOAD */}

                  <label>
                    Product Image

                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                    />

                    {productForm.image && (
                      <img
                        src={productForm.image}
                        alt="Selected product preview"
                        style={{
                          display: "block",
                          width: "120px",
                          height: "100px",
                          objectFit: "cover",
                          marginTop: "10px",
                          borderRadius: "8px",
                        }}
                      />
                    )}
                  </label>

                </div>

                <div className="farmer-form-actions">

                  <button
                    type="submit"
                    className="farmer-primary-btn"
                    disabled={saving}
                  >
                    {saving
                      ? "Saving..."
                      : editingProductId !== null
                      ? "Save Changes"
                      : "Add Product"}
                  </button>

                  <button
                    type="button"
                    className="farmer-cancel-btn"
                    onClick={resetProductForm}
                  >
                    Cancel
                  </button>

                </div>
              </form>
            )}

            {/* PRODUCT LIST */}

            <div className="farmer-product-list">

              {products.length === 0 ? (
                <p className="farmer-empty">
                  No products added yet.
                </p>
              ) : (
                products.map((product) => (
                  <div
                    className="farmer-product-row"
                    key={product.id}
                  >

                    <div className="farmer-product-icon">
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          style={{
                            width: "50px",
                            height: "50px",
                            objectFit: "cover",
                            borderRadius: "8px",
                          }}
                        />
                      ) : (
                        <Leaf size={23} />
                      )}
                    </div>

                    <div className="farmer-product-info">
                      <h3>{product.name}</h3>
                      <p>{product.category}</p>
                      <p>
                        ₹{product.price}/{product.unit}
                      </p>
                    </div>

                    <div className="farmer-product-stock">
                      <span>Stock</span>
                      <strong>
                        {product.stock} {product.unit}
                      </strong>
                    </div>

                    <div className="farmer-product-actions">

                      <button
                        onClick={() => handleEditProduct(product)}
                        aria-label="Edit product"
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        className="farmer-delete-btn"
                        onClick={() =>
                          handleDeleteProduct(product.id)
                        }
                        aria-label="Delete product"
                      >
                        <Trash2 size={17} />
                      </button>

                    </div>
                  </div>
                ))
              )}

            </div>
          </section>
        );

      // ======================================
      // ORDERS
      // ======================================

      case "orders":
        return (
          <section className="farmer-card">

            <div className="farmer-section-heading">
              <div>
                <h2>Manage Orders</h2>
                <p>
                  View customer purchases and update order status.
                </p>
              </div>
            </div>

            {message && (
              <div className="farmer-success-message">
                {message}
              </div>
            )}

            {error && (
              <div className="profile-error-message">
                {error}
              </div>
            )}

            <div className="farmer-order-list">

              {orders.length === 0 ? (
                <p className="farmer-empty">
                  No orders available.
                </p>
              ) : (
                orders.map((order) => (
                  <div
                    className="farmer-order-row"
                    key={order.id}
                  >

                    <div>
                      <h3>Order #{order.id}</h3>
                      <p>Customer: {order.customer}</p>
                      <p>
                        {order.product} × {order.quantity}
                      </p>
                      <strong>₹{order.total}</strong>
                    </div>

                    <div className="farmer-order-actions">

                      <span
                        className={`farmer-status ${order.status.toLowerCase()}`}
                      >
                        {order.status}
                      </span>

                      <select
                        value={order.status}
                        onChange={(e) =>
                          handleOrderStatus(
                            order.id,
                            e.target.value
                          )
                        }
                        aria-label={`Update status for order ${order.id}`}
                      >
                        <option>Pending</option>
                        <option>Processing</option>
                        <option>Delivered</option>
                        <option>Cancelled</option>
                      </select>

                    </div>
                  </div>
                ))
              )}

            </div>
          </section>
        );

      // ======================================
      // PROFILE
      // ======================================

      case "profile":
        return (
          <section className="farmer-card">

            <div className="farmer-section-heading">
              <div>
                <h2>Farmer Profile</h2>
                <p>Manage your farm and contact details.</p>
              </div>

              {!isEditingProfile && (
                <button
                  className="farmer-primary-btn"
                  onClick={() => {
                    setIsEditingProfile(true);
                    setMessage("");
                    setError("");
                  }}
                >
                  <Pencil size={16} /> Edit Profile
                </button>
              )}

            </div>

            {message && (
              <div className="farmer-success-message">
                {message}
              </div>
            )}

            {error && (
              <div className="profile-error-message">
                {error}
              </div>
            )}

            <form
              className="farmer-profile-form"
              onSubmit={handleProfileSubmit}
            >

              {[
                ["name", "Farm Name"],
                ["owner", "Owner Name"],
                ["email", "Email Address"],
                ["phone", "Phone Number"],
                ["address", "Farm Address"],
              ].map(([field, label]) => (
                <label key={field}>
                  {label}

                  <input
                    type="text"
                    value={farmer[field] || ""}
                    disabled={!isEditingProfile}
                    onChange={(e) =>
                      setFarmer({
                        ...farmer,
                        [field]: e.target.value,
                      })
                    }
                    required
                  />
                </label>
              ))}

              {isEditingProfile && (
                <div className="farmer-form-actions">

                  <button
                    type="submit"
                    className="farmer-primary-btn"
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>

                  <button
                    type="button"
                    className="farmer-cancel-btn"
                    onClick={handleProfileCancel}
                  >
                    Cancel
                  </button>

                </div>
              )}

            </form>
          </section>
        );

      // ======================================
      // OVERVIEW
      // ======================================

      default:
        return (
          <>

            <div className="farmer-welcome">

              <div>
                <h1>
                  Welcome, {farmer.name || "Farmer"}!
                </h1>

                <p>
                  Manage your farm and grow your business with
                  FARM2HOME.
                </p>
              </div>

              <button
                className="farmer-primary-btn"
                onClick={() => setActiveTab("products")}
              >
                Manage Products <ArrowRight size={17} />
              </button>

            </div>

            <div className="farmer-stats">

              <div className="farmer-stat-card">
                <div className="farmer-stat-icon green">
                  <IndianRupee />
                </div>

                <div>
                  <p>Delivered Sales</p>
                  <h2>₹{totalSales}</h2>
                </div>
              </div>

              <div className="farmer-stat-card">
                <div className="farmer-stat-icon orange">
                  <ShoppingBag />
                </div>

                <div>
                  <p>Total Orders</p>
                  <h2>{statistics.totalOrders}</h2>
                </div>
              </div>

              <div className="farmer-stat-card">
                <div className="farmer-stat-icon blue">
                  <Package />
                </div>

                <div>
                  <p>Total Products</p>
                  <h2>{statistics.totalProducts}</h2>
                </div>
              </div>

              <div className="farmer-stat-card">
                <div className="farmer-stat-icon purple">
                  <Clock />
                </div>

                <div>
                  <p>Pending Orders</p>
                  <h2>{pendingOrders}</h2>
                </div>
              </div>

            </div>

            <section className="farmer-card">

              <div className="farmer-section-heading">
                <div>
                  <h2>Recent Orders</h2>
                  <p>
                    Latest orders received from customers.
                  </p>
                </div>

                <button onClick={() => setActiveTab("orders")}>
                  View All <ArrowRight size={16} />
                </button>
              </div>

              {orders.length === 0 ? (
                <p className="farmer-empty">
                  No recent orders.
                </p>
              ) : (
                orders.slice(0, 3).map((order) => (
                  <div
                    className="farmer-order-row"
                    key={order.id}
                  >

                    <div>
                      <h3>Order #{order.id}</h3>
                      <p>
                        {order.customer} · {order.product}
                      </p>
                      <strong>₹{order.total}</strong>
                    </div>

                    <span
                      className={`farmer-status ${order.status.toLowerCase()}`}
                    >
                      {order.status}
                    </span>

                  </div>
                ))
              )}

            </section>

          </>
        );
    }
  };

  // ==========================================
  // MAIN RENDER
  // ==========================================

  return (
    <>
      <Navbar />

      <div className="farmer-dashboard">

        <button
          className="farmer-mobile-menu"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          aria-label="Toggle farmer menu"
        >
          {sidebarOpen ? <X /> : <Menu />}
        </button>

        <aside
          className={`farmer-sidebar ${
            sidebarOpen ? "show" : ""
          }`}
        >

          <div className="farmer-brand">
            <Leaf size={25} />
            <span>Farmer Panel</span>
          </div>

          <div className="farmer-user">

            <div className="farmer-avatar">
              {(farmer.name || "F").charAt(0).toUpperCase()}
            </div>

            <div>
              <h3>{farmer.name || "Farmer"}</h3>
              <p>Farmer Account</p>
            </div>

          </div>

          <nav className="farmer-menu">

            {menuItems.map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  className={
                    activeTab === item.id ? "active" : ""
                  }
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                    setMessage("");
                    setError("");
                  }}
                >
                  <Icon size={19} />
                  {item.label}
                </button>
              );
            })}

          </nav>

          <button
            className="farmer-logout"
            onClick={handleLogout}
          >
            <LogOut size={19} />
            Logout
          </button>

        </aside>

        <main className="farmer-main">

          {loading ? (
            <div className="farmer-card">
              <p>Loading farmer dashboard...</p>
            </div>
          ) : error && !farmer.name ? (
            <div className="farmer-card">

              <p className="profile-error-message">
                {error}
              </p>

              <button
                className="farmer-primary-btn"
                onClick={loadFarmerData}
              >
                Try Again
              </button>

            </div>
          ) : (
            <>
              {error && (
                <div className="profile-error-message">
                  {error}
                </div>
              )}

              {renderContent()}
            </>
          )}

        </main>
      </div>
    </>
  );
}

export default FarmerDashboard;
