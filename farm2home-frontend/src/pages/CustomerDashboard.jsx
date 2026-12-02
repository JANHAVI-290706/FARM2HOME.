
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  User,
  ShoppingBag,
  MapPin,
  LogOut,
  Package,
  Clock,
  CheckCircle,
  Menu,
  X,
  Leaf,
  ArrowRight,
  ArrowLeft,
  CreditCard,
  Pencil,
  Plus,
  Trash2,
  Star,
} from "lucide-react";

import Navbar from "../components/Navbar";
import customerService from "../services/customerService";
import authService from "../services/authService";

import "../styles/CustomerDashboard.css";

function CustomerDashboard() {
  const navigate = useNavigate();

  // ==========================================
  // STATE
  // ==========================================

  const [customer, setCustomer] = useState({
    name: "",
    email: "",
    phone: "",
  });

  const [addresses, setAddresses] = useState([]);
  const [orders, setOrders] = useState([]);

  const [statistics, setStatistics] = useState({
    totalOrders: 0,
    deliveredOrders: 0,
    pendingOrders: 0,
    totalSpent: 0,
  });

  const [addressForm, setAddressForm] = useState({
    label: "Home",
    fullName: "",
    phone: "",
    addressLine: "",
    city: "",
    state: "",
    pincode: "",
  });

  const [editingAddressId, setEditingAddressId] = useState(null);

  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isEditingAddress, setIsEditingAddress] = useState(false);

  const [profileMessage, setProfileMessage] = useState("");
  const [addressMessage, setAddressMessage] = useState("");
  const [apiError, setApiError] = useState("");

  const [selectedOrder, setSelectedOrder] = useState(null);

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);

  // ==========================================
  // SIDEBAR MENU
  // ==========================================

  const menuItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "profile", label: "My Profile", icon: User },
    { id: "orders", label: "My Orders", icon: ShoppingBag },
    { id: "address", label: "My Address", icon: MapPin },
  ];

  // ==========================================
  // FORMAT ORDER
  // ==========================================

  const formatOrder = (order) => {
    const items = Array.isArray(order.items)
      ? order.items
      : (order.products || []).map((name) => ({
          name,
          quantity: 1,
          price: 0,
        }));

    return {
      ...order,
      id: order.id || order.orderId,
      date: order.createdAt
        ? new Date(order.createdAt).toLocaleDateString("en-IN")
        : order.date || "Date unavailable",
      items,
      total: Number(order.total ?? order.totalAmount ?? 0),
      payment:
        order.payment ||
        order.paymentMethod ||
        "Not specified",
    };
  };

  // ==========================================
  // FORMAT ADDRESS
  // ==========================================

  const formatAddress = (address) => ({
    ...address,
    id: address.id || address._id,
    addressLine: address.addressLine || address.address || "",
  });

  // ==========================================
  // LOAD CUSTOMER DATA FROM MONGODB
  // ==========================================

  const loadDashboard = async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);

      setApiError("");

      const [
        profileResponse,
        ordersResponse,
        dashboardResponse,
        addressResponse,
      ] = await Promise.all([
        customerService.getProfile(),
        customerService.getOrders(),
        customerService.getDashboard(),
        customerService.getAddresses(),
      ]);

      const profile = profileResponse.customer || {};

      const savedAddresses = (
        addressResponse.addresses || []
      ).map(formatAddress);

      setAddresses(savedAddresses);

      const defaultAddress =
        savedAddresses.find((address) => address.isDefault) ||
        savedAddresses[0];

      setCustomer({
        name: profile.name || "",
        email: profile.email || "",
        phone: profile.phone || "",
      });

      const formattedOrders = (
        ordersResponse.orders || []
      ).map(formatOrder);

      setOrders(formattedOrders);

      setStatistics(
        dashboardResponse.statistics || {
          totalOrders: formattedOrders.length,
          deliveredOrders: formattedOrders.filter(
            (order) => order.status === "Delivered"
          ).length,
          pendingOrders: formattedOrders.filter(
            (order) =>
              order.status === "Pending" ||
              order.status === "Processing"
          ).length,
          totalSpent: 0,
        }
      );

      return {
        profile,
        addresses: savedAddresses,
        defaultAddress,
      };
    } catch (error) {
      console.error("Customer dashboard error:", error);

      setApiError(
        error.message || "Unable to load customer dashboard."
      );

      return null;
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  // ==========================================
  // ORDER STATISTICS
  // ==========================================

  const deliveredOrders = orders.filter(
    (order) => order.status === "Delivered"
  ).length;

  const processingOrders = orders.filter(
    (order) =>
      order.status === "Processing" ||
      order.status === "Pending"
  ).length;

  // ==========================================
  // LOGOUT
  // ==========================================

  const handleLogout = () => {
    authService.logout();
    navigate("/login");
  };

  // ==========================================
  // OPEN ORDER DETAILS
  // ==========================================

  const handleOpenOrder = (order) => {
    setSelectedOrder(order);
    setActiveTab("order-details");
    setSidebarOpen(false);
  };

  // ==========================================
  // UPDATE CUSTOMER PROFILE
  // ==========================================

  const handleProfileSave = async (event) => {
    event.preventDefault();

    try {
      setSavingProfile(true);
      setProfileMessage("");
      setApiError("");

      const response = await customerService.updateProfile({
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
      });

      const updatedCustomer = response.customer || {};

      setCustomer({
        name: updatedCustomer.name ?? customer.name,
        email: updatedCustomer.email ?? customer.email,
        phone: updatedCustomer.phone ?? customer.phone,
      });

      setIsEditingProfile(false);
      setProfileMessage("Profile updated successfully!");
    } catch (error) {
      setApiError(
        error.message || "Unable to update profile."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  // ==========================================
  // RESET ADDRESS FORM
  // ==========================================

  const resetAddressForm = () => {
    setAddressForm({
      label: "Home",
      fullName: customer.name,
      phone: customer.phone,
      addressLine: "",
      city: "",
      state: "",
      pincode: "",
    });

    setEditingAddressId(null);
  };

  // ==========================================
  // ADD NEW ADDRESS
  // ==========================================

  const handleNewAddress = () => {
    resetAddressForm();
    setIsEditingAddress(true);
    setAddressMessage("");
    setApiError("");
  };

  // ==========================================
  // EDIT EXISTING ADDRESS
  // ==========================================

  const handleEditAddress = (address) => {
    setEditingAddressId(address.id);

    setAddressForm({
      label: address.label || "Home",
      fullName: address.fullName || "",
      phone: address.phone || "",
      addressLine: address.addressLine || "",
      city: address.city || "",
      state: address.state || "",
      pincode: address.pincode || "",
    });

    setIsEditingAddress(true);
    setAddressMessage("");
    setApiError("");
  };

  // ==========================================
  // SAVE ADDRESS
  // ==========================================

  const handleAddressSave = async (event) => {
    event.preventDefault();

    try {
      setSavingAddress(true);
      setAddressMessage("");
      setApiError("");

      if (!/^\d{6}$/.test(addressForm.pincode)) {
        setApiError("Please enter a valid 6-digit PIN code.");
        return;
      }

      const payload = {
        ...addressForm,
        isDefault: addresses.length === 0,
      };

      if (editingAddressId) {
        await customerService.editAddress(
          editingAddressId,
          payload
        );
      } else {
        await customerService.addAddress(payload);
      }

      await loadDashboard(false);

      setIsEditingAddress(false);
      resetAddressForm();

      setAddressMessage(
        editingAddressId
          ? "Address updated successfully!"
          : "Address added successfully!"
      );
    } catch (error) {
      setApiError(
        error.message || "Unable to save address."
      );
    } finally {
      setSavingAddress(false);
    }
  };

  // ==========================================
  // DELETE ADDRESS
  // ==========================================

  const handleDeleteAddress = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this address?"
    );

    if (!confirmed) return;

    try {
      setApiError("");
      setAddressMessage("");

      await customerService.deleteAddress(id);
      await loadDashboard(false);

      setAddressMessage("Address deleted successfully!");
    } catch (error) {
      setApiError(
        error.message || "Unable to delete address."
      );
    }
  };

  // ==========================================
  // SET DEFAULT ADDRESS
  // ==========================================

  const handleSetDefaultAddress = async (id) => {
    try {
      setApiError("");
      setAddressMessage("");

      await customerService.setDefaultAddress(id);
      await loadDashboard(false);

      setAddressMessage("Default address updated successfully!");
    } catch (error) {
      setApiError(
        error.message || "Unable to update default address."
      );
    }
  };

  // ==========================================
  // CANCEL ADDRESS EDITING
  // ==========================================

  const handleCancelAddress = () => {
    setIsEditingAddress(false);
    resetAddressForm();
    setApiError("");
  };

  // ==========================================
  // ORDER CARD
  // ==========================================

  const renderOrderCard = (order) => (
    <div className="customer-order" key={order.id}>
      <div className="order-info">
        <h3>Order #{order.id}</h3>
        <p>{order.date}</p>

        <p>
          {order.items
            .map((item) => item.name)
            .join(", ")}
        </p>
      </div>

      <div className="order-right">
        <strong>₹{order.total.toLocaleString("en-IN")}</strong>

        <span
          className={`order-status ${String(
            order.status
          ).toLowerCase()}`}
        >
          {order.status}
        </span>

        <button
          className="view-order-btn"
          onClick={() => handleOpenOrder(order)}
        >
          View Details
        </button>
      </div>
    </div>
  );

  // ==========================================
  // EMPTY ORDERS
  // ==========================================

  const renderEmptyOrders = () => (
    <div className="empty-orders">
      <ShoppingBag size={45} />

      <h3>No Orders Yet</h3>

      <p>Your purchases will appear here.</p>

      <Link to="/shop" className="customer-shop-btn">
        Start Shopping
      </Link>
    </div>
  );

  // ==========================================
  // ADDRESS CARD
  // ==========================================

  const renderAddressCard = (address) => (
    <div className="customer-order" key={address.id}>
      <div className="order-info">
        <h3>
          {address.label || "Address"}
          {address.isDefault && " (Default)"}
        </h3>

        <p>{address.fullName}</p>
        <p>{address.addressLine}</p>

        <p>
          {[address.city, address.state]
            .filter(Boolean)
            .join(", ")}
          {address.pincode ? ` - ${address.pincode}` : ""}
        </p>

        <p>{address.phone}</p>
      </div>

      <div className="order-right">
        {address.isDefault ? (
          <span className="order-status delivered">
            Default
          </span>
        ) : (
          <button
            className="view-order-btn"
            onClick={() => handleSetDefaultAddress(address.id)}
          >
            <Star size={14} />
            Set Default
          </button>
        )}

        <button
          className="view-order-btn"
          onClick={() => handleEditAddress(address)}
        >
          <Pencil size={14} />
          Edit
        </button>

        <button
          className="view-order-btn"
          onClick={() => handleDeleteAddress(address.id)}
        >
          <Trash2 size={14} />
          Delete
        </button>
      </div>
    </div>
  );

  // ==========================================
  // ADDRESS FORM
  // ==========================================

  const renderAddressForm = () => (
    <form
      className="profile-edit-form"
      onSubmit={handleAddressSave}
    >
      <div className="profile-field">
        <label>Address Label</label>

        <select
          value={addressForm.label}
          onChange={(event) =>
            setAddressForm({
              ...addressForm,
              label: event.target.value,
            })
          }
        >
          <option value="Home">Home</option>
          <option value="Work">Work</option>
          <option value="Other">Other</option>
        </select>
      </div>

      <div className="profile-field">
        <label>Full Name</label>

        <input
          type="text"
          value={addressForm.fullName}
          onChange={(event) =>
            setAddressForm({
              ...addressForm,
              fullName: event.target.value,
            })
          }
          required
        />
      </div>

      <div className="profile-field">
        <label>Contact Number</label>

        <input
          type="tel"
          value={addressForm.phone}
          onChange={(event) =>
            setAddressForm({
              ...addressForm,
              phone: event.target.value,
            })
          }
          required
        />
      </div>

      <div className="profile-field">
        <label>Delivery Address</label>

        <textarea
          value={addressForm.addressLine}
          onChange={(event) =>
            setAddressForm({
              ...addressForm,
              addressLine: event.target.value,
            })
          }
          rows={3}
          required
        />
      </div>

      <div className="profile-field">
        <label>City</label>

        <input
          type="text"
          value={addressForm.city}
          onChange={(event) =>
            setAddressForm({
              ...addressForm,
              city: event.target.value,
            })
          }
        />
      </div>

      <div className="profile-field">
        <label>State</label>

        <input
          type="text"
          value={addressForm.state}
          onChange={(event) =>
            setAddressForm({
              ...addressForm,
              state: event.target.value,
            })
          }
        />
      </div>

      <div className="profile-field">
        <label>PIN Code</label>

        <input
          type="text"
          value={addressForm.pincode}
          maxLength={6}
          pattern="[0-9]{6}"
          onChange={(event) =>
            setAddressForm({
              ...addressForm,
              pincode: event.target.value.replace(/\D/g, ""),
            })
          }
          required
        />
      </div>

      <div className="profile-edit-actions">
        <button
          type="submit"
          className="save-profile-btn"
          disabled={savingAddress}
        >
          {savingAddress ? "Saving..." : "Save Address"}
        </button>

        <button
          type="button"
          className="cancel-profile-btn"
          onClick={handleCancelAddress}
        >
          Cancel
        </button>
      </div>
    </form>
  );

  // ==========================================
  // PAGE CONTENT
  // ==========================================

  const renderContent = () => {
    switch (activeTab) {
      // ========================================
      // PROFILE
      // ========================================

      case "profile":
        return (
          <section className="customer-card">
            <div className="customer-page-heading">
              <div>
                <h2>My Profile</h2>
                <p>
                  Manage your personal account information.
                </p>
              </div>

              {!isEditingProfile && (
                <button
                  className="edit-profile-btn"
                  onClick={() => {
                    setProfileMessage("");
                    setApiError("");
                    setIsEditingProfile(true);
                  }}
                >
                  <Pencil size={16} />
                  Edit Profile
                </button>
              )}
            </div>

            {profileMessage && (
              <div className="profile-success-message">
                {profileMessage}
              </div>
            )}

            <form
              className="profile-edit-form"
              onSubmit={handleProfileSave}
            >
              <div className="profile-field">
                <label>Full Name</label>

                <input
                  type="text"
                  value={customer.name}
                  disabled={!isEditingProfile}
                  onChange={(event) =>
                    setCustomer({
                      ...customer,
                      name: event.target.value,
                    })
                  }
                  required
                />
              </div>

              <div className="profile-field">
                <label>Email Address</label>

                <input
                  type="email"
                  value={customer.email}
                  disabled={!isEditingProfile}
                  onChange={(event) =>
                    setCustomer({
                      ...customer,
                      email: event.target.value,
                    })
                  }
                  required
                />
              </div>

              <div className="profile-field">
                <label>Phone Number</label>

                <input
                  type="tel"
                  value={customer.phone}
                  disabled={!isEditingProfile}
                  onChange={(event) =>
                    setCustomer({
                      ...customer,
                      phone: event.target.value,
                    })
                  }
                  required
                />
              </div>

              {isEditingProfile && (
                <div className="profile-edit-actions">
                  <button
                    type="submit"
                    className="save-profile-btn"
                    disabled={savingProfile}
                  >
                    {savingProfile
                      ? "Saving..."
                      : "Save Changes"}
                  </button>

                  <button
                    type="button"
                    className="cancel-profile-btn"
                    onClick={() => {
                      setIsEditingProfile(false);
                      loadDashboard(false);
                    }}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </form>
          </section>
        );

      // ========================================
      // ADDRESS
      // ========================================

      case "address":
        return (
          <section className="customer-card">
            <div className="customer-page-heading">
              <div>
                <h2>My Addresses</h2>
                <p>
                  Manage your saved delivery addresses.
                </p>
              </div>

              {!isEditingAddress && (
                <button
                  className="edit-profile-btn"
                  onClick={handleNewAddress}
                >
                  <Plus size={16} />
                  Add Address
                </button>
              )}
            </div>

            {addressMessage && (
              <div className="profile-success-message">
                {addressMessage}
              </div>
            )}

            {isEditingAddress ? (
              renderAddressForm()
            ) : (
              <div className="customer-orders">
                {addresses.length > 0 ? (
                  addresses.map(renderAddressCard)
                ) : (
                  <div className="empty-orders">
                    <MapPin size={45} />
                    <h3>No Saved Addresses</h3>
                    <p>
                      Add an address to make your deliveries easier.
                    </p>

                    <button
                      className="customer-shop-btn"
                      onClick={handleNewAddress}
                    >
                      <Plus size={16} />
                      Add Your First Address
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        );

      // ========================================
      // MY ORDERS
      // ========================================

      case "orders":
        return (
          <section className="customer-card">
            <div className="customer-page-heading">
              <div>
                <h2>My Orders</h2>
                <p>
                  View and track your previous purchases.
                </p>
              </div>
            </div>

            <div className="customer-orders">
              {orders.length > 0
                ? orders.map(renderOrderCard)
                : renderEmptyOrders()}
            </div>
          </section>
        );

      // ========================================
      // ORDER DETAILS
      // ========================================

      case "order-details":
        return (
          <section className="customer-card">
            <button
              className="back-orders-btn"
              onClick={() => setActiveTab("orders")}
            >
              <ArrowLeft size={17} />
              Back to My Orders
            </button>

            {selectedOrder && (
              <>
                <div className="order-detail-header">
                  <div>
                    <h2>Order Details</h2>
                    <p>Order #{selectedOrder.id}</p>
                    <p>{selectedOrder.date}</p>
                  </div>

                  <span
                    className={`order-status ${String(
                      selectedOrder.status
                    ).toLowerCase()}`}
                  >
                    {selectedOrder.status}
                  </span>
                </div>

                <div className="order-detail-section">
                  <h3>
                    <Package size={19} />
                    Products Ordered
                  </h3>

                  {selectedOrder.items.map((item, index) => (
                    <div
                      className="detail-product"
                      key={item.productId || index}
                    >
                      <div>
                        <h4>{item.name}</h4>
                        <p>Quantity: {item.quantity}</p>
                        <p>Unit price: ₹{item.price}</p>
                      </div>

                      <strong>
                        ₹
                        {(
                          Number(item.price) *
                          Number(item.quantity)
                        ).toLocaleString("en-IN")}
                      </strong>
                    </div>
                  ))}
                </div>

                <div className="order-detail-section">
                  <h3>
                    <MapPin size={19} />
                    Delivery Information
                  </h3>

                  <p>{customer.name}</p>
                  <p>
                    {selectedOrder.address || "Address unavailable"}
                  </p>
                  <p>Phone: {customer.phone}</p>
                </div>

                <div className="order-detail-section">
                  <h3>
                    <CreditCard size={19} />
                    Payment Information
                  </h3>

                  <p>
                    Payment Method: {selectedOrder.payment}
                  </p>
                </div>

                <div className="order-detail-total">
                  <span>Total Amount</span>
                  <strong>
                    ₹{selectedOrder.total.toLocaleString("en-IN")}
                  </strong>
                </div>
              </>
            )}
          </section>
        );

      // ========================================
      // OVERVIEW
      // ========================================

      default:
        return (
          <>
            <div className="customer-welcome">
              <div>
                <h1>
                  Welcome back, {customer.name}!
                </h1>

                <p>
                  Here's what's happening with your
                  FARM2HOME account.
                </p>
              </div>

              <Link
                to="/shop"
                className="customer-shop-btn"
              >
                Continue Shopping
                <ArrowRight size={17} />
              </Link>
            </div>

            <div className="customer-stats">
              <div className="customer-stat-card">
                <div className="stat-icon blue">
                  <Package />
                </div>

                <div>
                  <p>Total Orders</p>
                  <h2>{statistics.totalOrders}</h2>
                </div>
              </div>

              <div className="customer-stat-card">
                <div className="stat-icon orange">
                  <Clock />
                </div>

                <div>
                  <p>Processing</p>
                  <h2>
                    {statistics.pendingOrders ?? processingOrders}
                  </h2>
                </div>
              </div>

              <div className="customer-stat-card">
                <div className="stat-icon green">
                  <CheckCircle />
                </div>

                <div>
                  <p>Delivered</p>
                  <h2>
                    {statistics.deliveredOrders ?? deliveredOrders}
                  </h2>
                </div>
              </div>
            </div>

            <section className="customer-card">
              <div className="customer-section-heading">
                <div>
                  <h2>Recent Orders</h2>
                  <p>
                    Check the status of your recent purchases.
                  </p>
                </div>

                <button
                  onClick={() => setActiveTab("orders")}
                >
                  View All <ArrowRight size={16} />
                </button>
              </div>

              <div className="customer-orders">
                {orders.length > 0
                  ? orders.slice(0, 2).map(renderOrderCard)
                  : renderEmptyOrders()}
              </div>
            </section>

            <section className="customer-card">
              <div className="customer-section-heading">
                <div>
                  <h2>Default Delivery Address</h2>
                  <p>Your currently selected delivery address.</p>
                </div>

                <button
                  onClick={() => setActiveTab("address")}
                >
                  Manage Addresses <ArrowRight size={16} />
                </button>
              </div>

              {addresses.length > 0 ? (
                (() => {
                  const defaultAddress =
                    addresses.find((address) => address.isDefault) ||
                    addresses[0];

                  return (
                    <div className="customer-order">
                      <div className="order-info">
                        <h3>{defaultAddress.label || "Address"}</h3>
                        <p>{defaultAddress.fullName}</p>
                        <p>{defaultAddress.addressLine}</p>
                        <p>
                          {defaultAddress.city},{" "}
                          {defaultAddress.state} -{" "}
                          {defaultAddress.pincode}
                        </p>
                      </div>
                    </div>
                  );
                })()
              ) : (
                <p>No delivery address saved yet.</p>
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

      <div className="customer-dashboard">
        <button
          className="customer-mobile-menu"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          aria-label="Toggle dashboard menu"
        >
          {sidebarOpen ? <X /> : <Menu />}
        </button>

        {/* SIDEBAR */}

        <aside
          className={`customer-sidebar ${
            sidebarOpen ? "show" : ""
          }`}
        >
          <div className="customer-sidebar-brand">
            <Leaf size={25} />
            <span>My Account</span>
          </div>

          <div className="customer-user">
            <div className="customer-avatar">
              {(customer.name || "C")
                .charAt(0)
                .toUpperCase()}
            </div>

            <div>
              <h3>{customer.name || "Customer"}</h3>
              <p>Customer</p>
            </div>
          </div>

          <nav className="customer-menu">
            {menuItems.map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  className={
                    activeTab === item.id ||
                    (activeTab === "order-details" &&
                      item.id === "orders")
                      ? "active"
                      : ""
                  }
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                    setApiError("");
                  }}
                >
                  <Icon size={19} />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            className="customer-logout"
            onClick={handleLogout}
          >
            <LogOut size={19} />
            Logout
          </button>
        </aside>

        {/* MAIN CONTENT */}

        <main className="customer-main">
          {loading ? (
            <section className="customer-card">
              <h2>Loading your dashboard...</h2>
            </section>
          ) : (
            <>
              {apiError && (
                <div
                  className="profile-error-message"
                  role="alert"
                >
                  {apiError}

                  <button
                    onClick={() => loadDashboard()}
                    style={{ marginLeft: "12px" }}
                  >
                    Try Again
                  </button>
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

export default CustomerDashboard;
