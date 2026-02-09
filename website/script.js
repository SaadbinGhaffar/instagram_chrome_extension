// ============================================
// Landing Page JavaScript
// ============================================

document.addEventListener("DOMContentLoaded", function () {
  // FAQ Accordion
  initFAQ();

  // Pricing Toggle
  initPricingToggle();

  // Mobile Menu
  initMobileMenu();

  // Smooth Scroll
  initSmoothScroll();

  // Navbar Scroll Effect
  initNavbarScroll();
});

// ============================================
// FAQ Accordion
// ============================================
function initFAQ() {
  const faqItems = document.querySelectorAll(".faq-item");

  faqItems.forEach((item) => {
    const question = item.querySelector(".faq-question");

    question.addEventListener("click", () => {
      // Close other items
      faqItems.forEach((otherItem) => {
        if (otherItem !== item && otherItem.classList.contains("active")) {
          otherItem.classList.remove("active");
        }
      });

      // Toggle current item
      item.classList.toggle("active");
    });
  });
}

// ============================================
// Pricing Toggle (Monthly/Yearly)
// ============================================
function initPricingToggle() {
  const toggle = document.getElementById("billingToggle");
  const monthlyPrices = document.querySelectorAll(".monthly-price");
  const yearlyPrices = document.querySelectorAll(".yearly-price");
  const toggleLabels = document.querySelectorAll(
    ".pricing-toggle span:not(.save-badge)",
  );

  if (!toggle) return;

  toggle.addEventListener("change", () => {
    const isYearly = toggle.checked;

    monthlyPrices.forEach((el) => {
      el.style.display = isYearly ? "none" : "inline";
    });

    yearlyPrices.forEach((el) => {
      el.style.display = isYearly ? "inline" : "none";
    });

    // Update active label
    toggleLabels.forEach((label, index) => {
      label.classList.toggle("active", index === (isYearly ? 1 : 0));
    });
  });
}

// ============================================
// Mobile Menu
// ============================================
function initMobileMenu() {
  const menuBtn = document.querySelector(".mobile-menu-btn");
  const navLinks = document.querySelector(".nav-links");

  if (!menuBtn || !navLinks) return;

  menuBtn.addEventListener("click", () => {
    navLinks.classList.toggle("mobile-open");
    menuBtn.classList.toggle("active");
  });
}

// ============================================
// Smooth Scroll
// ============================================
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", function (e) {
      e.preventDefault();

      const targetId = this.getAttribute("href");
      if (targetId === "#") return;

      const target = document.querySelector(targetId);
      if (target) {
        const navHeight = document.querySelector(".navbar").offsetHeight;
        const targetPosition =
          target.getBoundingClientRect().top + window.pageYOffset - navHeight;

        window.scrollTo({
          top: targetPosition,
          behavior: "smooth",
        });
      }
    });
  });
}

// ============================================
// Navbar Scroll Effect
// ============================================
function initNavbarScroll() {
  const navbar = document.querySelector(".navbar");

  window.addEventListener("scroll", () => {
    if (window.scrollY > 50) {
      navbar.classList.add("scrolled");
    } else {
      navbar.classList.remove("scrolled");
    }
  });
}
