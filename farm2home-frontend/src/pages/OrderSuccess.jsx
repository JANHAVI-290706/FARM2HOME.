
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  CheckCircle,
  Package,
  ShoppingBag,
  MapPin,
} from "lucide-react";

import Navbar from "../components/Navbar";
import orderService from "../services/orderService";

import "../styles/OrderSuccess.css";

function OrderSuccess() {
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function fetchOrder() {
      const savedOrder = sessionStorage.getItem(
        "farm2home_current_order"
      );

      if (!savedOrder) {
        navigate("/home", { replace: true });
        return;
      }

      let localOrder;

      try {
        localOrder = JSON.parse(savedOrder);
      } catch {
        sessionStorage.removeItem("farm2home_current_order");
        navigate("/home", { replace: true });
        return;
      }

      // Display saved checkout details while fetching backend data.
      if (isMounted) {
        setOrder(localOrder);
      }

      try {
        const response = await orderService.getById(
          localOrder.orderId
        );

        if (response.success && response.order && isMounted) {
          const backendOrder = response.order;

          setOrder({
            ...localOrder,
            orderId: backendOrder.id,
            total: backendOrder.totalAmount,
            date: backendOrder.createdAt,
            paymentMethod: backendOrder.paymentMethod,
            status: backendOrder.status,
            address: backendOrder.address,
          });
        }
      } catch (error) {
        console.error("Order fetch error:", error);
        // Keep the saved confirmation details if the API is unavailable.
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchOrder();

    return () => {
      isMounted = false;
    };
  }, [navigate]);

  if (!order || loading) {
    return (
      <>
        <Navbar />
        <main className="order-success-page">
          <div className="order-success-container">
            <h2>Loading your order confirmation...</h2>
          </div>
        </main>
      </>
    );
  }

  const customer =
    typeof order.customer === "object" && order.customer !== null
      ? order.customer
      : {};

  const address = customer.house
    ? [
        customer.house,
        customer.street,
        customer.city,
        customer.state,
        customer.pincode ? "PIN Code: " + customer.pincode : "",
      ]
        .filter(Boolean)
        .join(", ")
    : order.address || "Address not available";

  const paymentMethod =
    order.paymentMethod || customer.paymentMethod || "Not specified";

  const orderStatus = order.status || "Pending";

  const orderDate = order.date
    ? new Date(order.date).toLocaleString()
    : "Not available";

  return (
    <>
      <Navbar />

      <main className="order-success-page">
        <div className="order-success-container">

          {/* Success Message */}

          <div className="success-header">
            <div className="success-icon">
              <CheckCircle size={65} />
            </div>

            <h1>Order Placed Successfully!</h1>

            <p>
              Thank you for shopping with FARM2HOME.
              Your fresh farm products are on their way!
            </p>

            <div className="order-id-box">
              <span>Order ID</span>
              <strong>{order.orderId}</strong>
            </div>
          </div>

          {/* Order Details */}

          <div className="success-details-grid">

            {/* Delivery Information */}

            <section className="success-card">
              <div className="success-card-heading">
                <MapPin size={21} />
                <h2>Delivery Address</h2>
              </div>

              <div className="success-address">
                <strong>
                  {customer.fullName || "Customer"}
                </strong>

                <p>{address}</p>

                {customer.phone && (
                  <p>Mobile: {customer.phone}</p>
                )}

                {customer.email && (
                  <p>Email: {customer.email}</p>
                )}

                {customer.instructions && (
                  <p>
                    <strong>Instructions:</strong>{" "}
                    {customer.instructions}
                  </p>
                )}
              </div>
            </section>

            {/* Order Information */}

            <section className="success-card">
              <div className="success-card-heading">
                <Package size={21} />
                <h2>Order Information</h2>
              </div>

              <div className="success-info-row">
                <span>Order Date</span>
                <strong>{orderDate}</strong>
              </div>

              <div className="success-info-row">
                <span>Payment Method</span>
                <strong>{paymentMethod}</strong>
              </div>

              <div className="success-info-row">
                <span>Order Status</span>
                <strong className="order-confirmed">
                  {orderStatus}
                </strong>
              </div>
            </section>

          </div>

          {/* Ordered Products */}

          <section className="success-card success-products-card">
            <div className="success-card-heading">
              <ShoppingBag size={21} />
              <h2>Ordered Products</h2>
            </div>

            <div className="success-products-list">
              {order.items?.map((item) => (
                <div
                  className="success-product"
                  key={item.productId || item.id}
                >
                  <img
                    src={item.image}
                    alt={item.name}
                  />

                  <div className="success-product-info">
                    <h3>{item.name}</h3>
                    <p>Quantity: {item.quantity}</p>
                  </div>

                  <strong>
                    ₹{Number(item.price) * Number(item.quantity)}
                  </strong>
                </div>
              ))}
            </div>

            <div className="success-total">
              <span>Total Amount Payable</span>
              <strong>₹{order.total}</strong>
            </div>
          </section>

          {/* Footer Message */}

          <div className="success-footer">
            <div>
              <CheckCircle size={19} />
              <span>
                Your order has been recorded successfully.
              </span>
            </div>

            <p>
              Thank you for supporting local farmers.
              Freshness delivered from farm to home!
            </p>

            <Link to="/shop" className="success-shop-button">
              Continue Shopping
            </Link>

            <Link to="/home" className="success-home-link">
              Back to Home
            </Link>
          </div>

        </div>
      </main>
    </>
  );
}

export default OrderSuccess;
