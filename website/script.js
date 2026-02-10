/**
 * Rizz.AI â€” Landing Page JavaScript
 * Handles interactivity for the dating-focused landing page
 */

document.addEventListener("DOMContentLoaded", () => {
  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  // Mobile Menu Toggle
  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const navLinks = document.querySelector(".nav-links");

  if (mobileMenuBtn && navLinks) {
    mobileMenuBtn.addEventListener("click", () => {
      navLinks.classList.toggle("active");
      mobileMenuBtn.classList.toggle("active");
    });

    // Close menu when clicking a link
    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navLinks.classList.remove("active");
        mobileMenuBtn.classList.remove("active");
      });
    });
  }

  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  // Navbar Scroll Effect
  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  const navbar = document.querySelector(".navbar");
  let lastScroll = 0;

  window.addEventListener(
    "scroll",
    () => {
      const currentScroll = window.pageYOffset;

      if (currentScroll > 50) {
        navbar.style.boxShadow = "0 4px 20px rgba(0,0,0,0.06)";
      } else {
        navbar.style.boxShadow = "none";
      }

      lastScroll = currentScroll;
    },
    { passive: true },
  );

  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  // Pricing Toggle (Monthly/Yearly)
  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  const billingToggle = document.getElementById("billingToggle");
  const toggleLabels = document.querySelectorAll(".toggle-label");
  const monthlyPrices = document.querySelectorAll(".monthly-price");
  const yearlyPrices = document.querySelectorAll(".yearly-price");

  if (billingToggle) {
    billingToggle.addEventListener("change", () => {
      const isYearly = billingToggle.checked;

      toggleLabels.forEach((label) => {
        label.classList.toggle(
          "active",
          (label.dataset.period === "yearly") === isYearly,
        );
      });

      monthlyPrices.forEach((el) => {
        el.style.display = isYearly ? "none" : "inline";
      });
      yearlyPrices.forEach((el) => {
        el.style.display = isYearly ? "inline" : "none";
      });
    });
  }

  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  // FAQ Accordion
  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  const faqItems = document.querySelectorAll(".faq-item");

  faqItems.forEach((item) => {
    const question = item.querySelector(".faq-question");
    const answer = item.querySelector(".faq-answer");

    question.addEventListener("click", () => {
      const isOpen = item.classList.contains("active");

      // Close all others
      faqItems.forEach((otherItem) => {
        if (otherItem !== item) {
          otherItem.classList.remove("active");
          otherItem.querySelector(".faq-answer").style.maxHeight = "0";
        }
      });

      // Toggle current
      item.classList.toggle("active");
      if (isOpen) {
        answer.style.maxHeight = "0";
      } else {
        answer.style.maxHeight = answer.scrollHeight + "px";
      }
    });
  });

  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  // Smooth Scroll for Anchor Links
  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", function (e) {
      const targetId = this.getAttribute("href");
      if (targetId === "#") return;

      const target = document.querySelector(targetId);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
    });
  });

  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  // Scroll Animations (Intersection Observer)
  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  const observerOptions = {
    threshold: 0.1,
    rootMargin: "0px 0px -50px 0px",
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = "1";
        entry.target.style.transform = "translateY(0)";
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  // Animate sections on scroll
  const animateElements = document.querySelectorAll(
    ".empathy-card, .feature-card, .pricing-card, .testimonial-card, .step, .personality-card, .feature-showcase",
  );

  animateElements.forEach((el) => {
    el.style.opacity = "0";
    el.style.transform = "translateY(20px)";
    el.style.transition = "opacity 0.5s ease, transform 0.5s ease";
    observer.observe(el);
  });

  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  // Phone Mockup Reply Click Animation
  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  const rizzOptions = document.querySelectorAll(".rizz-option");

  rizzOptions.forEach((option) => {
    option.addEventListener("click", () => {
      // Visual feedback
      option.style.background = "rgba(236, 72, 153, 0.15)";
      option.style.borderLeftColor = "#ec4899";

      setTimeout(() => {
        // Reset
        if (option.classList.contains("safe")) {
          option.style.background = "rgba(16, 185, 129, 0.08)";
          option.style.borderLeftColor = "#10b981";
        } else if (option.classList.contains("confident")) {
          option.style.background = "rgba(139, 92, 246, 0.08)";
          option.style.borderLeftColor = "#8b5cf6";
        } else {
          option.style.background = "rgba(236, 72, 153, 0.08)";
          option.style.borderLeftColor = "#ec4899";
        }
      }, 300);
    });
  });

  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  // Typing Indicator Animation in Demo
  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  const rizzPanel = document.querySelector(".rizz-panel");
  if (rizzPanel) {
    // Auto-show the panel with a slight delay for effect
    rizzPanel.style.opacity = "0";
    rizzPanel.style.transform = "translateY(10px)";
    rizzPanel.style.transition = "all 0.5s ease";

    const panelObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setTimeout(() => {
              rizzPanel.style.opacity = "1";
              rizzPanel.style.transform = "translateY(0)";
            }, 500);
            panelObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.3 },
    );

    panelObserver.observe(rizzPanel);
  }

  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  // Stripe Checkout Integration (Clerk-aware)
  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  const API_URL = localStorage.getItem("rizz_api_url") || "http://localhost:3000";
  const CLERK_PUBLISHABLE_KEY = localStorage.getItem("rizz_clerk_key") || "pk_test_your_clerk_publishable_key";

  // Initialize Clerk for auth-aware checkout
  let clerkInstance = null;

  async function loadClerk() {
    return new Promise((resolve) => {
      if (window.Clerk) {
        const c = new window.Clerk(CLERK_PUBLISHABLE_KEY);
        c.load().then(() => { clerkInstance = c; resolve(c); });
        return;
      }
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/@clerk/clerk-js@latest/dist/clerk.browser.js";
      script.crossOrigin = "anonymous";
      script.onload = () => {
        const c = new window.Clerk(CLERK_PUBLISHABLE_KEY);
        c.load().then(() => { clerkInstance = c; resolve(c); });
      };
      script.onerror = () => resolve(null);
      document.head.appendChild(script);
    });
  }

  // Attach checkout handlers
  document.querySelectorAll(".checkout-btn").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.preventDefault();

      const plan = btn.dataset.plan;
      const billing = billingToggle && billingToggle.checked ? "yearly" : "monthly";

      // Load Clerk and check auth
      const clerk = clerkInstance || (await loadClerk());

      if (!clerk || !clerk.user) {
        // Not signed in â†’ redirect to signup with plan info
        window.location.href = `signup.html?plan=${plan}&billing=${billing}`;
        return;
      }

      // Disable button and show loading
      const originalText = btn.textContent;
      btn.textContent = "Redirecting to checkout...";
      btn.style.pointerEvents = "none";
      btn.style.opacity = "0.7";

      try {
        // Get Clerk session token
        const token = await clerk.session.getToken();

        const res = await fetch(`${API_URL}/payments/create-checkout-session`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ plan, billing }),
        });

        const data = await res.json();

        if (data.checkoutUrl) {
          window.location.href = data.checkoutUrl;
        } else if (data.mode === "demo") {
          showCheckoutModal(data);
          btn.textContent = originalText;
          btn.style.pointerEvents = "auto";
          btn.style.opacity = "1";
        } else {
          throw new Error(data.error || "Failed to create checkout session");
        }
      } catch (err) {
        console.error("Checkout error:", err);
        alert(
          "Checkout error: " +
            err.message +
            "\n\nMake sure the backend is running on " +
            API_URL,
        );
        btn.textContent = originalText;
        btn.style.pointerEvents = "auto";
        btn.style.opacity = "1";
      }
    });
  });

  function showCheckoutModal(data) {
    const existing = document.getElementById("checkout-modal");
    if (existing) existing.remove();

    const modal = document.createElement("div");
    modal.id = "checkout-modal";
    modal.style.cssText =
      "position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.7);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(8px)";

    const steps = data.setupInstructions || {};
    const products = steps.products || [];

    modal.innerHTML =
      '<div style="background:#1a1225;border:1px solid rgba(255,255,255,0.1);border-radius:20px;max-width:500px;width:100%;padding:32px;color:#f1f5f9;font-family:Inter,sans-serif;max-height:80vh;overflow-y:auto">' +
      '<div style="text-align:center;margin-bottom:20px"><div style="font-size:36px;margin-bottom:8px">ðŸ’³</div>' +
      '<h3 style="font-size:20px;font-weight:700;margin:0">Stripe Demo Mode</h3>' +
      '<p style="color:#94a3b8;font-size:14px;margin-top:8px">Stripe is not configured yet. Follow the steps in your .env file to enable real payments.</p></div>' +
      '<div style="background:rgba(139,92,246,0.08);border-radius:12px;padding:16px;margin-bottom:16px">' +
      '<ol style="margin:0;padding-left:20px;font-size:13px;line-height:2;color:#cbd5e1">' +
      "<li>Create a Stripe account at stripe.com</li>" +
      "<li>Get API keys from Dashboard â†’ Developers</li>" +
      "<li>Add STRIPE_SECRET_KEY to .env</li>" +
      "<li>Create products in Stripe Dashboard</li>" +
      "<li>Copy Price IDs to .env</li>" +
      "<li>Set up webhook endpoint</li>" +
      "<li>Restart the server</li>" +
      "</ol></div>" +
      (products.length > 0
        ? '<div style="margin-bottom:16px"><p style="font-size:12px;font-weight:600;color:#8b5cf6;margin-bottom:8px">Products to Create:</p>' +
          products
            .map(function (p) {
              return (
                '<div style="background:rgba(255,255,255,0.04);border-radius:8px;padding:8px 12px;margin-bottom:4px;font-size:12px;color:#94a3b8"><strong style="color:#ec4899">' +
                p.name +
                "</strong> â€” " +
                p.price +
                ' <code style="background:rgba(0,0,0,0.3);padding:1px 6px;border-radius:4px;font-size:11px">' +
                p.envVar +
                "</code></div>"
              );
            })
            .join("") +
          "</div>"
        : "") +
      '<div style="display:flex;gap:12px">' +
      '<a href="https://dashboard.stripe.com/test/apikeys" target="_blank" style="flex:1;text-align:center;padding:12px;background:linear-gradient(135deg,#ec4899,#8b5cf6);color:white;text-decoration:none;border-radius:10px;font-weight:600;font-size:13px">Open Stripe Dashboard</a>' +
      '<button id="close-checkout-modal" style="flex:1;padding:12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);color:#94a3b8;border-radius:10px;cursor:pointer;font-weight:600;font-size:13px;font-family:inherit">Close</button>' +
      "</div></div>";

    document.body.appendChild(modal);

    modal.addEventListener("click", function (e) {
      if (e.target === modal) modal.remove();
    });
    document
      .getElementById("close-checkout-modal")
      .addEventListener("click", function () {
        modal.remove();
      });
  }

  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  // Console Easter Egg
  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  console.log(
    "%cðŸ’• Rizz.AI %câ€” Stop Overthinking, Start Connecting",
    "color: #ec4899; font-size: 20px; font-weight: bold;",
    "color: #8b5cf6; font-size: 14px;",
  );
});
