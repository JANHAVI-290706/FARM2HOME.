import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useCart } from "../context/CartContext";
import Navbar from "../components/Navbar";
import orderService from "../services/orderService";

import "../styles/Checkout.css";

function Checkout() {
  const navigate = useNavigate();

  const {
    cartItems,
    cartCount,
    cartTotal,
    clearCart,
  } = useCart();

  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    email: "",
    house: "",
    street: "",
    city: "",
    state: "",
    pincode: "",
    instructions: "",
    paymentMethod: "Cash on Delivery",
  });

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Full name is required.";
    }

    if (!/^[6-9]\d{9}$/.test(formData.phone)) {
      newErrors.phone = "Enter a valid 10-digit mobile number.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Enter a valid email address.";
    }

    if (!formData.house.trim()) {
      newErrors.house = "House / Flat number is required.";
    }

    if (!formData.street.trim()) {
      newErrors.street = "Street / Area is required.";
    }

    if (!formData.city.trim()) {
      newErrors.city = "City is required.";
    }

    if (!formData.state.trim()) {
      newErrors.state = "State is required.";
    }

    if (!/^\d{6}$/.test(formData.pincode)) {
      newErrors.pincode = "Enter a valid 6-digit PIN code.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();

    if (submitting) return;

    if (cartItems.length === 0) {
      setApiError("Your cart is empty. Please add products before checkout.");
      return;
    }

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    setApiError("");

    const deliveryAddress = [
      formData.house,
      formData.street,
      formData.city,
      formData.state,
      "PIN Code: " + formData.pincode,
      formData.instructions
        ? "Instructions: " + formData.instructions
        : "",
    ]
      .filter(Boolean)
      .join(", ");

    const orderPayload = {
      customer: formData.fullName.trim(),
      email: formData.email.trim(),
      items: cartItems.map((item) => ({
        productId: String(item.productId || item.id),
        name: item.name,
        price: Number(item.price),
        unit: item.unit || "",
        quantity: Number(item.quantity),
      })),
      address: deliveryAddress,
      paymentMethod: formData.paymentMethod,
    };

    try {
      const response = await orderService.create(orderPayload);

      if (!response.success || !response.order) {
        throw new Error(response.message || "Unable to place your order.");
      }

      const backendOrder = response.order;

      // Preserve the structure used by the Order Success page.
      const order = {
        orderId: backendOrder.id,
        customer: {
          ...formData,
          fullName: backendOrder.customer,
        },
        items: [...cartItems],
        total: backendOrder.totalAmount,
        itemCount: cartCount,
        deliveryCharges: 0,
        date: backendOrder.createdAt,
        paymentMethod: backendOrder.paymentMethod,
        status: backendOrder.status,
        address: backendOrder.address,
      };

      sessionStorage.setItem(
        "farm2home_current_order",
        JSON.stringify(order)
      );

      await clearCart();

      navigate("/order-success");
    } catch (error) {
      console.error("Place order error:", error);
      setApiError(
        error.message || "Something went wrong while placing your order."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <>
        <Navbar />

        <div className="checkout-empty">
          <h2>Your cart is empty!</h2>

          <p>
            Add some fresh products before proceeding to checkout.
          </p>

          <Link to="/shop">
            Explore Products
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />

      <main className="checkout-page">
        <div className="checkout-container">

          <div className="checkout-heading">
            <span>FARM2HOME / CART / CHECKOUT</span>

            <h1>Complete Your Order</h1>

            <p>
              Just a few details and your fresh farm products
              will be on their way!
            </p>
          </div>

          <form onSubmit={handlePlaceOrder}>
            <div className="checkout-layout">

              {/* DELIVERY FORM */}

              <section className="checkout-form-card">

                <h2>Delivery Information</h2>

                <p className="checkout-section-description">
                  Where should we deliver your fresh products?
                </p>

                <div className="checkout-form-grid">

                  <div className="checkout-field full-width">
                    <label>Full Name *</label>

                    <input
                      type="text"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleChange}
                      placeholder="Enter your full name"
                    />

                    {errors.fullName && (
                      <small>{errors.fullName}</small>
                    )}
                  </div>

                  <div className="checkout-field">
                    <label>Mobile Number *</label>

                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="10-digit mobile number"
                      maxLength="10"
                    />

                    {errors.phone && (
                      <small>{errors.phone}</small>
                    )}
                  </div>

                  <div className="checkout-field">
                    <label>Email Address *</label>

                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="Enter your email"
                    />

                    {errors.email && (
                      <small>{errors.email}</small>
                    )}
                  </div>

                  <div className="checkout-field full-width">
                    <label>House / Flat Number *</label>

                    <input
                      type="text"
                      name="house"
                      value={formData.house}
                      onChange={handleChange}
                      placeholder="House number, apartment name"
                    />

                    {errors.house && (
                      <small>{errors.house}</small>
                    )}
                  </div>

                  <div className="checkout-field full-width">
                    <label>Street / Area *</label>

                    <input
                      type="text"
                      name="street"
                      value={formData.street}
                      onChange={handleChange}
                      placeholder="Enter street or area"
                    />

                    {errors.street && (
                      <small>{errors.street}</small>
                    )}
                  </div>

                  <div className="checkout-field">
                    <label>City *</label>

                    <input
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      placeholder="Enter city"
                    />

                    {errors.city && (
                      <small>{errors.city}</small>
                    )}
                  </div>

                  <div className="checkout-field">
                    <label>State *</label>

                    <input
                      type="text"
                      name="state"
                      value={formData.state}
                      onChange={handleChange}
                      placeholder="Enter state"
                    />

                    {errors.state && (
                      <small>{errors.state}</small>
                    )}
                  </div>

                  <div className="checkout-field full-width">
                    <label>PIN Code *</label>

                    <input
                      type="text"
                      name="pincode"
                      value={formData.pincode}
                      onChange={handleChange}
                      placeholder="6-digit PIN code"
                      maxLength="6"
                    />

                    {errors.pincode && (
                      <small>{errors.pincode}</small>
                    )}
                  </div>

                  <div className="checkout-field full-width">
                    <label>
                      Delivery Instructions (Optional)
                    </label>

                    <textarea
                      name="instructions"
                      value={formData.instructions}
                      onChange={handleChange}
                      placeholder="Any special delivery instructions?"
                      rows="3"
                    />
                  </div>

                </div>

                {/* PAYMENT METHOD */}

                <div className="checkout-payment">

                  <h2>Payment Method</h2>

                  <label className="payment-option">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="Cash on Delivery"
                      checked={
                        formData.paymentMethod === "Cash on Delivery"
                      }
                      onChange={handleChange}
                    />

                    <span>
                      <strong>Cash on Delivery</strong>

                      <small>
                        Pay when your order arrives.
                      </small>
                    </span>
                  </label>

                  <label className="payment-option">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="UPI"
                      checked={formData.paymentMethod === "UPI"}
                      onChange={handleChange}
                    />

                    <span>
                      <strong>UPI</strong>

                      <small>
                        Online payment integration will be added later.
                      </small>
                    </span>
                  </label>

                </div>

              </section>

              {/* ORDER SUMMARY */}

              <aside className="checkout-summary-card">

                <h2>Your Order</h2>

                <div className="checkout-summary-items">

                  {cartItems.map((item) => (
                    <div
                      className="checkout-summary-product"
                      key={item.id}
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                      />

                      <div>
                        <h3>{item.name}</h3>

                        <p>Qty: {item.quantity}</p>
                      </div>

                      <strong>
                        ₹{item.price * item.quantity}
                      </strong>
                    </div>
                  ))}

                </div>

                <div className="checkout-summary-divider"></div>

                <div className="checkout-summary-row">
                  <span>Total Items</span>
                  <strong>{cartCount}</strong>
                </div>

                <div className="checkout-summary-row">
                  <span>Subtotal</span>
                  <strong>₹{cartTotal}</strong>
                </div>

                <div className="checkout-summary-row">
                  <span>Delivery Charges</span>
                  <strong className="checkout-free">
                    FREE
                  </strong>
                </div>

                <div className="checkout-summary-divider"></div>

                <div className="checkout-grand-total">
                  <span>Total Amount</span>
                  <strong>₹{cartTotal}</strong>
                </div>

                {apiError && (
                  <p className="checkout-error" role="alert">
                    {apiError}
                  </p>
                )}

                <button
                  type="submit"
                  className="place-order-btn"
                  disabled={submitting}
                >
                  {submitting
                    ? "Placing Order..."
                    : "Place Order · ₹" + cartTotal}
                </button>

                <p className="checkout-secure-note">
                  Fresh products directly from local farmers.
                </p>

                <Link
                  to="/cart"
                  className="back-to-cart-link"
                >
                  ← Back to Cart
                </Link>

              </aside>

            </div>
          </form>

        </div>
      </main>
    </>
  );
}

export default Checkout;