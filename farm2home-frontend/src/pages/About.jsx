
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { Leaf, HeartHandshake, ShoppingBasket } from "lucide-react";
import "../styles/InfoPages.css";

function About() {
  return (
    <>
      <Navbar />

      <main className="info-page">
        <section className="info-hero">
          <Leaf size={38} />
          <span>ABOUT FARM2HOME</span>
          <h1>Fresh from Farms to Your Home</h1>
          <p>
            Connecting customers directly with farmers for
            fresh, quality products and convenient shopping.
          </p>
        </section>

        <section className="info-content">
          <h2>Who We Are</h2>

          <p className="info-description">
            FARM2HOME is a web-based farm-to-customer marketplace
            designed to connect farmers and customers through one
            convenient online platform.
          </p>

          <div className="info-card-grid">
            <article className="info-card">
              <div className="info-card-icon">
                <Leaf size={30} />
              </div>
              <h3>Fresh & Quality Products</h3>
              <p>
                Discover fresh products listed by farmers
                on our marketplace.
              </p>
            </article>

            <article className="info-card">
              <div className="info-card-icon">
                <HeartHandshake size={30} />
              </div>
              <h3>Supporting Farmers</h3>
              <p>
                Help local farmers connect directly with
                customers and grow their businesses.
              </p>
            </article>

            <article className="info-card">
              <div className="info-card-icon">
                <ShoppingBasket size={30} />
              </div>
              <h3>Easy Online Shopping</h3>
              <p>
                Browse products, add them to your cart and
                manage orders through one platform.
              </p>
            </article>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}

export default About;
