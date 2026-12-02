
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Package,
  ShoppingBag,
  IndianRupee,
  UserCircle,
  Menu,
  X,
  Search,
  Trash2,
  LogOut,
  Leaf,
  TrendingUp,
} from "lucide-react";

import Navbar from "../components/Navbar";
import adminService from "../services/adminService";
import "../styles/AdminDashboard.css";

function AdminDashboard() {
  const navigate = useNavigate();

  const initialProfile = {
    name: "",
    email: "",
    phone: "",
  };

  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);

  const [statistics, setStatistics] = useState({
    totalUsers: 0,
    totalCustomers: 0,
    totalFarmers: 0,
    totalProducts: 0,
    totalOrders: 0,
    deliveredRevenue: 0,
  });

  const [profile, setProfile] = useState(initialProfile);
  const [savedProfile, setSavedProfile] = useState(initialProfile);

  const [searchTerm, setSearchTerm] = useState("");
  const [editingProfile, setEditingProfile] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedMessage, setSavedMessage] = useState("");

  // ==========================================
  // LOAD ADMIN DASHBOARD DATA
  // ==========================================

  const loadAdminData = async () => {
    try {
      setLoading(true);
      setError("");

      const [
        dashboardResponse,
        usersResponse,
        productsResponse,
        ordersResponse,
        profileResponse,
      ] = await Promise.all([
        adminService.getDashboard(),
        adminService.getUsers(),
        adminService.getProducts(),
        adminService.getOrders(),
        adminService.getProfile(),
      ]);

      setStatistics(
        dashboardResponse.statistics || {
          totalUsers: 0,
          totalCustomers: 0,
          totalFarmers: 0,
          totalProducts: 0,
          totalOrders: 0,
          deliveredRevenue: 0,
        }
      );

      setUsers(
        (usersResponse.users || []).map((user) => ({
          ...user,
          role:
            user.role.charAt(0).toUpperCase() +
            user.role.slice(1).toLowerCase(),
        }))
      );

      setProducts(productsResponse.products || []);
      setOrders(ordersResponse.orders || []);

      const adminProfile =
        profileResponse.profile || initialProfile;

      setProfile(adminProfile);
      setSavedProfile(adminProfile);
    } catch (err) {
      setError(
        err.message || "Unable to load admin dashboard."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  // ==========================================
  // SEARCH FILTERS
  // ==========================================

  const filteredUsers = useMemo(
    () =>
      users.filter((user) =>
        `${user.name} ${user.email} ${user.role}`
          .toLowerCase()
          .includes(searchTerm.toLowerCase())
      ),
    [users, searchTerm]
  );

  const filteredProducts = useMemo(
    () =>
      products.filter((product) =>
        `${product.name} ${product.category} ${
          product.farmer || ""
        }`
          .toLowerCase()
          .includes(searchTerm.toLowerCase())
      ),
    [products, searchTerm]
  );

  const filteredOrders = useMemo(
    () =>
      orders.filter((order) =>
        `${order.id} ${order.customer} ${
          order.product || ""
        } ${order.status}`
          .toLowerCase()
          .includes(searchTerm.toLowerCase())
      ),
    [orders, searchTerm]
  );

  // ==========================================
  // NAVIGATION
  // ==========================================

  const changeTab = (tab) => {
    setActiveTab(tab);
    setSearchTerm("");
    setSavedMessage("");
    setError("");
    setSidebarOpen(false);
  };

  const navigationItems = [
    {
      id: "overview",
      label: "Overview",
      icon: LayoutDashboard,
    },
    {
      id: "users",
      label: "Manage Users",
      icon: Users,
    },
    {
      id: "products",
      label: "Manage Products",
      icon: Package,
    },
    {
      id: "orders",
      label: "Manage Orders",
      icon: ShoppingBag,
    },
    {
      id: "profile",
      label: "Admin Profile",
      icon: UserCircle,
    },
  ];

  const handleLogout = () => {
    navigate("/login");
  };

  // ==========================================
  // REFRESH DASHBOARD STATISTICS
  // ==========================================

  const refreshStatistics = async () => {
    const response = await adminService.getDashboard();

    if (response.statistics) {
      setStatistics(response.statistics);
    }
  };

  // ==========================================
  // UPDATE USER STATUS
  // ==========================================

  const handleUserStatus = async (id, currentStatus) => {
    const newStatus =
      currentStatus === "Active" ? "Blocked" : "Active";

    try {
      setError("");
      setSavedMessage("");

      await adminService.updateUserStatus(id, newStatus);

      const response = await adminService.getUsers();

      setUsers(
        (response.users || []).map((user) => ({
          ...user,
          role:
            user.role.charAt(0).toUpperCase() +
            user.role.slice(1).toLowerCase(),
        }))
      );

      await refreshStatistics();

      setSavedMessage(
        `User ${newStatus.toLowerCase()} successfully.`
      );
    } catch (err) {
      setError(err.message || "Unable to update user status.");
    }
  };

  // ==========================================
  // DELETE PRODUCT
  // ==========================================

  const handleDeleteProduct = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to remove this product?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setSavedMessage("");

      await adminService.deleteProduct(id);

      const response = await adminService.getProducts();

      setProducts(response.products || []);

      await refreshStatistics();

      setSavedMessage("Product deleted successfully.");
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
      setSavedMessage("");

      await adminService.updateOrderStatus(id, status);

      const response = await adminService.getOrders();

      setOrders(response.orders || []);

      await refreshStatistics();

      setSavedMessage("Order status updated successfully.");
    } catch (err) {
      setError(err.message || "Unable to update order status.");
    }
  };

  // ==========================================
  // UPDATE ADMIN PROFILE
  // ==========================================

  const saveProfile = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSavedMessage("");

      const response = await adminService.updateProfile(profile);

      const updatedProfile = response.profile || profile;

      setProfile(updatedProfile);
      setSavedProfile(updatedProfile);

      setEditingProfile(false);
      setSavedMessage("Admin profile updated successfully.");
    } catch (err) {
      setError(err.message || "Unable to update admin profile.");
    } finally {
      setSaving(false);
    }
  };

  const cancelProfileEdit = () => {
    setProfile(savedProfile);
    setEditingProfile(false);
    setError("");
    setSavedMessage("");
  };

  // ==========================================
  // MAIN RENDER
  // ==========================================

  return (
    <div className="admin-dashboard-page">
      <Navbar />

      <div className="admin-dashboard">
        {sidebarOpen && (
          <button
            className="admin-sidebar-overlay"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          />
        )}

        {/* SIDEBAR */}

        <aside
          className={`admin-sidebar ${
            sidebarOpen ? "admin-sidebar-open" : ""
          }`}
        >
          <div className="admin-sidebar-heading">
            <div className="admin-logo">
              <Leaf size={25} />
            </div>

            <div>
              <h2>Farm2Home</h2>
              <p>Admin Panel</p>
            </div>

            <button
              className="admin-close-sidebar"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close menu"
            >
              <X size={22} />
            </button>
          </div>

          <div className="admin-sidebar-links">
            {navigationItems.map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  className={`admin-nav-link ${
                    activeTab === item.id ? "active" : ""
                  }`}
                  onClick={() => changeTab(item.id)}
                >
                  <Icon size={19} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <button
            className="admin-logout-button"
            onClick={handleLogout}
          >
            <LogOut size={19} />
            <span>Logout</span>
          </button>
        </aside>

        {/* MAIN CONTENT */}

        <main className="admin-main-content">
          <header className="admin-topbar">
            <div className="admin-topbar-left">
              <button
                className="admin-menu-button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open menu"
              >
                <Menu size={24} />
              </button>

              <div>
                <p className="admin-topbar-label">
                  Welcome back,
                </p>
                <h1>{profile.name || "Administrator"}</h1>
              </div>
            </div>

            <div className="admin-topbar-badge">
              <UserCircle size={22} />
              <span>Administrator</span>
            </div>
          </header>

          {loading ? (
            <section className="admin-section">
              <div className="admin-panel">
                <p>Loading admin dashboard...</p>
              </div>
            </section>
          ) : error && !profile.name ? (
            <section className="admin-section">
              <div className="admin-panel">
                <p className="admin-error-message">{error}</p>

                <button
                  className="admin-save-button"
                  onClick={loadAdminData}
                >
                  Try Again
                </button>
              </div>
            </section>
          ) : (
            <>
              {error && (
                <p className="admin-error-message">{error}</p>
              )}

              {savedMessage && (
                <p className="admin-success-message">
                  {savedMessage}
                </p>
              )}

              {/* SEARCH */}

              {activeTab !== "overview" &&
                activeTab !== "profile" && (
                  <div className="admin-search-box">
                    <Search size={19} />

                    <input
                      type="text"
                      placeholder={`Search ${activeTab}...`}
                      value={searchTerm}
                      onChange={(event) =>
                        setSearchTerm(event.target.value)
                      }
                    />
                  </div>
                )}

              {/* ================================== */}
              {/* OVERVIEW */}
              {/* ================================== */}

              {activeTab === "overview" && (
                <section className="admin-section">
                  <div className="admin-section-heading">
                    <div>
                      <h2>Dashboard Overview</h2>
                      <p>
                        Monitor your Farm2Home platform activity.
                      </p>
                    </div>
                  </div>

                  <div className="admin-stats-grid">
                    <div className="admin-stat-card">
                      <div className="admin-stat-icon green">
                        <Users size={23} />
                      </div>
                      <p>Total Users</p>
                      <h3>{statistics.totalUsers}</h3>
                      <span>
                        {statistics.totalCustomers} customers ·{" "}
                        {statistics.totalFarmers} farmers
                      </span>
                    </div>

                    <div className="admin-stat-card">
                      <div className="admin-stat-icon orange">
                        <Package size={23} />
                      </div>
                      <p>Total Products</p>
                      <h3>{statistics.totalProducts}</h3>
                      <span>Listed products</span>
                    </div>

                    <div className="admin-stat-card">
                      <div className="admin-stat-icon blue">
                        <ShoppingBag size={23} />
                      </div>
                      <p>Total Orders</p>
                      <h3>{statistics.totalOrders}</h3>
                      <span>
                        {
                          orders.filter(
                            (order) => order.status === "Pending"
                          ).length
                        }{" "}
                        pending orders
                      </span>
                    </div>

                    <div className="admin-stat-card">
                      <div className="admin-stat-icon purple">
                        <IndianRupee size={23} />
                      </div>
                      <p>Delivered Revenue</p>
                      <h3>
                        ₹
                        {Number(
                          statistics.deliveredRevenue || 0
                        ).toLocaleString("en-IN")}
                      </h3>
                      <span>
                        <TrendingUp size={14} /> From delivered orders
                      </span>
                    </div>
                  </div>

                  <div className="admin-overview-grid">
                    <div className="admin-panel">
                      <div className="admin-panel-heading">
                        <h3>Recent Orders</h3>
                        <button
                          onClick={() => changeTab("orders")}
                        >
                          View all
                        </button>
                      </div>

                      <div className="admin-table-wrap">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>Order ID</th>
                              <th>Customer</th>
                              <th>Amount</th>
                              <th>Status</th>
                            </tr>
                          </thead>

                          <tbody>
                            {orders.slice(0, 4).map((order) => (
                              <tr key={order.id}>
                                <td>{order.id}</td>
                                <td>{order.customer}</td>
                                <td>₹{order.total}</td>
                                <td>
                                  <span
                                    className={`admin-status ${order.status.toLowerCase()}`}
                                  >
                                    {order.status}
                                  </span>
                                </td>
                              </tr>
                            ))}

                            {orders.length === 0 && (
                              <tr>
                                <td
                                  colSpan="4"
                                  className="admin-empty"
                                >
                                  No orders available.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="admin-panel admin-quick-panel">
                      <h3>Quick Management</h3>
                      <p>
                        Open a section to manage your platform.
                      </p>

                      <button onClick={() => changeTab("users")}>
                        <Users size={18} /> Manage Users
                      </button>

                      <button
                        onClick={() => changeTab("products")}
                      >
                        <Package size={18} /> Manage Products
                      </button>

                      <button onClick={() => changeTab("orders")}>
                        <ShoppingBag size={18} /> Manage Orders
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {/* ================================== */}
              {/* USERS */}
              {/* ================================== */}

              {activeTab === "users" && (
                <section className="admin-section">
                  <div className="admin-section-heading">
                    <div>
                      <h2>Manage Users</h2>
                      <p>
                        View customer and farmer accounts and manage
                        their access.
                      </p>
                    </div>

                    <span className="admin-count-label">
                      {filteredUsers.length} users
                    </span>
                  </div>

                  <div className="admin-panel">
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Role</th>
                            <th>Status</th>
                            <th>Action</th>
                          </tr>
                        </thead>

                        <tbody>
                          {filteredUsers.map((user) => (
                            <tr key={user.id}>
                              <td className="admin-person-cell">
                                {user.name}
                              </td>

                              <td>{user.email}</td>

                              <td>
                                <span
                                  className={`admin-role ${user.role.toLowerCase()}`}
                                >
                                  {user.role}
                                </span>
                              </td>

                              <td>
                                <span
                                  className={`admin-status ${user.status.toLowerCase()}`}
                                >
                                  {user.status}
                                </span>
                              </td>

                              <td>
                                <button
                                  className={`admin-action-button ${
                                    user.status === "Active"
                                      ? "block"
                                      : "activate"
                                  }`}
                                  onClick={() =>
                                    handleUserStatus(
                                      user.id,
                                      user.status
                                    )
                                  }
                                >
                                  {user.status === "Active"
                                    ? "Block"
                                    : "Activate"}
                                </button>
                              </td>
                            </tr>
                          ))}

                          {filteredUsers.length === 0 && (
                            <tr>
                              <td
                                colSpan="5"
                                className="admin-empty"
                              >
                                No users found.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </section>
              )}

              {/* ================================== */}
              {/* PRODUCTS */}
              {/* ================================== */}

              {activeTab === "products" && (
                <section className="admin-section">
                  <div className="admin-section-heading">
                    <div>
                      <h2>Manage Products</h2>
                      <p>
                        Review products listed by farmers on the
                        platform.
                      </p>
                    </div>

                    <span className="admin-count-label">
                      {filteredProducts.length} products
                    </span>
                  </div>

                  <div className="admin-panel">
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Product</th>
                            <th>Category</th>
                            <th>Farmer</th>
                            <th>Price</th>
                            <th>Stock</th>
                            <th>Action</th>
                          </tr>
                        </thead>

                        <tbody>
                          {filteredProducts.map((product) => (
                            <tr key={product.id}>
                              <td className="admin-person-cell">
                                {product.name}
                              </td>

                              <td>{product.category}</td>

                              <td>{product.farmer || "—"}</td>

                              <td>₹{product.price}</td>

                              <td>{product.stock}</td>

                              <td>
                                <button
                                  className="admin-delete-button"
                                  onClick={() =>
                                    handleDeleteProduct(product.id)
                                  }
                                  aria-label={`Delete ${product.name}`}
                                >
                                  <Trash2 size={17} /> Remove
                                </button>
                              </td>
                            </tr>
                          ))}

                          {filteredProducts.length === 0 && (
                            <tr>
                              <td
                                colSpan="6"
                                className="admin-empty"
                              >
                                No products found.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </section>
              )}

              {/* ================================== */}
              {/* ORDERS */}
              {/* ================================== */}

              {activeTab === "orders" && (
                <section className="admin-section">
                  <div className="admin-section-heading">
                    <div>
                      <h2>Manage Orders</h2>
                      <p>
                        Track orders and update their fulfilment
                        status.
                      </p>
                    </div>

                    <span className="admin-count-label">
                      {filteredOrders.length} orders
                    </span>
                  </div>

                  <div className="admin-panel">
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Order ID</th>
                            <th>Customer</th>
                            <th>Product</th>
                            <th>Total</th>
                            <th>Status</th>
                            <th>Update Status</th>
                          </tr>
                        </thead>

                        <tbody>
                          {filteredOrders.map((order) => (
                            <tr key={order.id}>
                              <td className="admin-person-cell">
                                {order.id}
                              </td>

                              <td>{order.customer}</td>

                              <td>
                                {order.product ||
                                  (order.items || [])
                                    .map((item) => item.name)
                                    .join(", ") ||
                                  "—"}
                              </td>

                              <td>₹{order.total}</td>

                              <td>
                                <span
                                  className={`admin-status ${order.status.toLowerCase()}`}
                                >
                                  {order.status}
                                </span>
                              </td>

                              <td>
                                <select
                                  className="admin-status-select"
                                  value={order.status}
                                  onChange={(event) =>
                                    handleOrderStatus(
                                      order.id,
                                      event.target.value
                                    )
                                  }
                                >
                                  <option value="Pending">
                                    Pending
                                  </option>
                                  <option value="Processing">
                                    Processing
                                  </option>
                                  <option value="Delivered">
                                    Delivered
                                  </option>
                                  <option value="Cancelled">
                                    Cancelled
                                  </option>
                                </select>
                              </td>
                            </tr>
                          ))}

                          {filteredOrders.length === 0 && (
                            <tr>
                              <td
                                colSpan="6"
                                className="admin-empty"
                              >
                                No orders found.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </section>
              )}

              {/* ================================== */}
              {/* ADMIN PROFILE */}
              {/* ================================== */}

              {activeTab === "profile" && (
                <section className="admin-section">
                  <div className="admin-section-heading">
                    <div>
                      <h2>Admin Profile</h2>
                      <p>
                        View and update administrator account details.
                      </p>
                    </div>
                  </div>

                  <div className="admin-profile-card">
                    <div className="admin-profile-avatar">
                      <UserCircle size={54} />
                    </div>

                    {editingProfile ? (
                      <form
                        className="admin-profile-form"
                        onSubmit={saveProfile}
                      >
                        <label>
                          Admin Name
                          <input
                            value={profile.name}
                            onChange={(event) =>
                              setProfile({
                                ...profile,
                                name: event.target.value,
                              })
                            }
                            required
                          />
                        </label>

                        <label>
                          Email Address
                          <input
                            type="email"
                            value={profile.email}
                            onChange={(event) =>
                              setProfile({
                                ...profile,
                                email: event.target.value,
                              })
                            }
                            required
                          />
                        </label>

                        <label>
                          Phone Number
                          <input
                            value={profile.phone}
                            onChange={(event) =>
                              setProfile({
                                ...profile,
                                phone: event.target.value,
                              })
                            }
                            required
                          />
                        </label>

                        <div className="admin-profile-actions">
                          <button
                            type="submit"
                            className="admin-save-button"
                            disabled={saving}
                          >
                            {saving ? "Saving..." : "Save Changes"}
                          </button>

                          <button
                            type="button"
                            className="admin-cancel-button"
                            onClick={cancelProfileEdit}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="admin-profile-details">
                        <h3>{profile.name}</h3>
                        <p>{profile.email}</p>
                        <p>{profile.phone}</p>
                        <span>Administrator</span>

                        <button
                          className="admin-save-button"
                          onClick={() => {
                            setEditingProfile(true);
                            setSavedMessage("");
                            setError("");
                          }}
                        >
                          Edit Profile
                        </button>
                      </div>
                    )}
                  </div>
                </section>
              )}
            </>
          )}

          <footer className="admin-footer">
            <p>© 2026 Farm2Home. Admin Dashboard.</p>
          </footer>
        </main>
      </div>
    </div>
  );
}

export default AdminDashboard;
