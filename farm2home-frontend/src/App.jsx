
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Welcome from "./pages/Welcome";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Shop from "./pages/Shop";
import ProductDetails from "./pages/ProductDetails";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import OrderSuccess from "./pages/OrderSuccess";
import Farmers from "./pages/Farmers";
import About from "./pages/About";
import Contact from "./pages/Contact";

import CustomerDashboard from "./pages/CustomerDashboard";
import FarmerDashboard from "./pages/FarmerDashboard";
import AdminDashboard from "./pages/AdminDashboard";

import { CartProvider } from "./context/CartContext";

// ==========================================
// PROTECTED ROUTE COMPONENT
// ==========================================

function ProtectedRoute({ allowedRole, children }) {
  const token = localStorage.getItem("farm2home_token");
  const storedUser = localStorage.getItem("farm2home_user");

  if (!token || !storedUser) {
    return <Navigate to="/login" replace />;
  }

  let user;

  try {
    user = JSON.parse(storedUser);
  } catch (error) {
    localStorage.removeItem("farm2home_token");
    localStorage.removeItem("farm2home_user");

    return <Navigate to="/login" replace />;
  }

  if (!user || user.role !== allowedRole) {
    const dashboardRoutes = {
      customer: "/customer-dashboard",
      farmer: "/farmer-dashboard",
      admin: "/admin-dashboard",
    };

    const correctDashboard = dashboardRoutes[user?.role];

    return (
      <Navigate
        to={correctDashboard || "/login"}
        replace
      />
    );
  }

  return children;
}

// ==========================================
// MAIN APP
// ==========================================

function App() {
  return (
    <BrowserRouter>
      <CartProvider>
        <Routes>
          {/* PUBLIC ROUTES */}
          <Route path="/" element={<Welcome />} />
          <Route path="/home" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/product/:id" element={<ProductDetails />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order-success" element={<OrderSuccess />} />
          <Route path="/farmers" element={<Farmers />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />

          {/* CUSTOMER DASHBOARD */}
          <Route
            path="/customer-dashboard"
            element={
              <ProtectedRoute allowedRole="customer">
                <CustomerDashboard />
              </ProtectedRoute>
            }
          />

          {/* FARMER DASHBOARD */}
          <Route
            path="/farmer-dashboard"
            element={
              <ProtectedRoute allowedRole="farmer">
                <FarmerDashboard />
              </ProtectedRoute>
            }
          />

          {/* ADMIN DASHBOARD */}
          <Route
            path="/admin-dashboard"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
        </Routes>
      </CartProvider>
    </BrowserRouter>
  );
}

export default App;
