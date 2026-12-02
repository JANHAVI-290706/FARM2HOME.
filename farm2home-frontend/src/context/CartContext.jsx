
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import cartService from "../services/cartService";
import authService from "../services/authService";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cartError, setCartError] = useState("");
  const [authVersion, setAuthVersion] = useState(0);

  const currentUser = authService.getCurrentUser();

  const userId =
    currentUser?._id || currentUser?.id || null;

  // Listen for login and logout events.
  useEffect(() => {
    const unsubscribe = authService.onAuthChange(() => {
      setAuthVersion((version) => version + 1);
    });

    return unsubscribe;
  }, []);

  // Load the current customer's cart.
  useEffect(() => {
    let active = true;

    const initializeCart = async () => {
      setCart([]);
      setCartError("");

      if (!userId || currentUser?.role !== "customer") {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        const response = await cartService.getCart();

        if (!active) return;

        setCart(
          Array.isArray(response.cart) ? response.cart : []
        );
      } catch (error) {
        console.error("Cart initialization error:", error);

        if (active) {
          setCartError(
            "Could not connect to the cart server."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    initializeCart();

    return () => {
      active = false;
    };
  }, [userId, authVersion]);

  // Refresh cart from backend.
  const syncCart = async () => {
    const response = await cartService.getCart();

    const items = Array.isArray(response.cart)
      ? response.cart
      : [];

    setCart(items);

    return items;
  };

  // Add product.
  const addToCart = async (productId, quantity = 1) => {
    const amount = Number(quantity);

    if (!productId || !Number.isInteger(amount) || amount < 1) {
      setCartError("Invalid product or quantity.");
      return false;
    }

    try {
      setCartError("");

      await cartService.add({
        productId: String(productId),
        quantity: amount,
      });

      await syncCart();

      return true;
    } catch (error) {
      console.error("Add to cart error:", error);

      setCartError(
        error.message || "Could not add the product."
      );

      return false;
    }
  };

  // Remove product.
  const removeFromCart = async (productId) => {
    try {
      setCartError("");

      await cartService.remove(String(productId));
      await syncCart();
    } catch (error) {
      console.error("Remove from cart error:", error);

      setCartError(
        "Could not remove the product. Please try again."
      );
    }
  };

  // Update quantity.
  const updateQuantity = async (productId, quantity) => {
    const amount = Number(quantity);

    if (!Number.isInteger(amount) || amount < 1) return;

    try {
      setCartError("");

      await cartService.update(String(productId), amount);
      await syncCart();
    } catch (error) {
      console.error("Update cart error:", error);

      setCartError(
        "Could not update the quantity. Please try again."
      );
    }
  };

  // Clear cart.
  const clearCart = async () => {
    try {
      setCartError("");

      await cartService.clear();
      setCart([]);
    } catch (error) {
      console.error("Clear cart error:", error);

      setCartError(
        "Could not clear the cart. Please try again."
      );
    }
  };

  // Format cart items.
  const cartItems = useMemo(() => {
    return cart.map((item) => ({
      ...item,
      id: item.productId,
      image: item.image || "",
      category: item.category || "",
      farmer: item.farmer || "Local Farmer",
      subtotal: Number(item.price) * Number(item.quantity),
    }));
  }, [cart]);

  // Calculate total quantity.
  const cartCount = useMemo(() => {
    return cartItems.reduce(
      (total, item) => total + Number(item.quantity),
      0
    );
  }, [cartItems]);

  // Calculate total price.
  const cartTotal = useMemo(() => {
    return cartItems.reduce(
      (total, item) => total + item.subtotal,
      0
    );
  }, [cartItems]);

  const value = {
    cart,
    cartItems,
    cartCount,
    cartTotal,
    loading,
    cartError,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}
