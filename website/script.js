/**
 * Rizz.AI — Landing Page JavaScript
 * Handles interactivity for the dating-focused landing page
 */

document.addEventListener("DOMContentLoaded", () => {
  // ═══════════════════════════════════════
  // Mobile Menu Toggle
  // ═══════════════════════════════════════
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

  // ═══════════════════════════════════════
  // Navbar Scroll Effect
  // ═══════════════════════════════════════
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

  // ═══════════════════════════════════════
  // Pricing Toggle (Monthly/Yearly)
  // ═══════════════════════════════════════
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

  // ═══════════════════════════════════════
  // FAQ Accordion
  // ═══════════════════════════════════════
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

  // ═══════════════════════════════════════
  // Smooth Scroll for Anchor Links
  // ═══════════════════════════════════════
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

  // ═══════════════════════════════════════
  // Scroll Animations (Intersection Observer)
  // ═══════════════════════════════════════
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

  // ═══════════════════════════════════════
  // Phone Mockup Reply Click Animation
  // ═══════════════════════════════════════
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

  // ═══════════════════════════════════════
  // Typing Indicator Animation in Demo
  // ═══════════════════════════════════════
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

  // ═══════════════════════════════════════
  // Console Easter Egg
  // ═══════════════════════════════════════
  console.log(
    "%c💕 Rizz.AI %c— Stop Overthinking, Start Connecting",
    "color: #ec4899; font-size: 20px; font-weight: bold;",
    "color: #8b5cf6; font-size: 14px;",
  );
});
