
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { MapPin, Phone, Mail } from "lucide-react";
import "../styles/InfoPages.css";

function Contact() {
  return (
    <>
      <Navbar />

      <main className="info-page">
        <section className="info-hero">
          <Mail size={38} />
          <span>GET IN TOUCH</span>
          <h1>Contact FARM2HOME</h1>
          <p>
            Have a question? Reach out to our support team.
          </p>
        </section>

        <section className="info-content">
          <h2>We'd Love to Hear From You</h2>

          <div className="info-card-grid contact-grid">
            <article className="info-card">
              <div className="info-card-icon">
                <MapPin size={30} />
              </div>
              <h3>Our Location</h3>
              <p>Bengaluru, India</p>
            </article>

            <article className="info-card">
              <div className="info-card-icon">
                <Phone size={30} />
              </div>
              <h3>Call Us</h3>
              <a href="tel:+919876543210">
                +91 98765 43210
              </a>
            </article>

            <article className="info-card">
              <div className="info-card-icon">
                <Mail size={30} />
              </div>
              <h3>Email Us</h3>
              <a href="mailto:support@farm2home.com">
                support@farm2home.com
              </a>
            </article>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}

export default Contact;
