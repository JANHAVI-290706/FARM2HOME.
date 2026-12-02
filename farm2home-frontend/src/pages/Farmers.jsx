
import { useEffect, useMemo, useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import productService from "../services/productService";
import { Leaf, MapPin, Package } from "lucide-react";
import { Link } from "react-router-dom";
import "../styles/InfoPages.css";

function Farmers() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProducts() {
      try {
        const response = await productService.getAll();

        if (response.success && Array.isArray(response.products)) {
          setProducts(response.products);
        } else {
          setError("Unable to load farmer information.");
        }
      } catch (err) {
        setError(err.message || "Unable to connect to the server.");
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  const farmers = useMemo(() => {
    const grouped = {};

    products.forEach((product) => {
      const name = product.farmer || product.farmerName;

      if (!name) return;

      if (!grouped[name]) {
        grouped[name] = [];
      }

      grouped[name].push(product);
    });

    return Object.entries(grouped).map(([name, items]) => ({
      name,
      products: items,
    }));
  }, [products]);

  return (
    <>
      <Navbar />

      <main className="info-page">
        <section className="info-hero">
          <Leaf size={38} />
          <span>OUR FARMING COMMUNITY</span>
          <h1>Meet Our Farmers</h1>
          <p>
            Discover the farmers behind the fresh products
            available on FARM2HOME.
          </p>
        </section>

        <section className="info-content">
          <h2>Our Local Farmers</h2>
          <p className="info-subtitle">
            Real farmers and products listed on our marketplace.
          </p>

          {loading && <p className="info-message">Loading farmers...</p>}

          {!loading && error && (
            <div className="info-message">
              <p>{error}</p>
              <button onClick={() => window.location.reload()}>
                Try Again
              </button>
            </div>
          )}

          {!loading && !error && farmers.length > 0 && (
            <div className="info-card-grid">
              {farmers.map((farmer) => (
                <article className="info-card" key={farmer.name}>
                  <div className="info-card-icon">
                    <Leaf size={30} />
                  </div>

                  <h3>{farmer.name}</h3>

                  <p>
                    <MapPin size={16} />
                    FARM2HOME Marketplace
                  </p>

                  <p>
                    <Package size={16} />
                    {farmer.products.length} listed products
                  </p>

                  <div className="farmer-product-list">
                    {farmer.products.map((product) => (
                      <Link
                        to={`/product/${product.id}`}
                        key={product.id}
                      >
                        {product.name} – ₹{product.price}
                      </Link>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}

          {!loading && !error && farmers.length === 0 && (
            <p className="info-message">
              No farmers are currently listed.
            </p>
          )}

          <div className="info-action">
            <Link to="/shop" className="info-button">
              Explore Products
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}

export default Farmers;
