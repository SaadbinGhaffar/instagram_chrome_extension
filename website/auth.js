// ============================================
// Authentication JavaScript
// ============================================

const API_URL = "http://localhost:3000";

// ============================================
// Signup Form Handler
// ============================================
const signupForm = document.getElementById("signupForm");
if (signupForm) {
  signupForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const btn = signupForm.querySelector('button[type="submit"]');
    btn.classList.add("loading");

    const formData = new FormData(signupForm);
    const data = {
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
    };

    try {
      const response = await fetch(`${API_URL}/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (response.ok) {
        // Save token
        localStorage.setItem("authToken", result.token);
        localStorage.setItem("user", JSON.stringify(result.user));

        // Redirect to dashboard or success page
        window.location.href = "dashboard.html";
      } else {
        showError(result.error || "Signup failed. Please try again.");
      }
    } catch (error) {
      showError("Connection error. Please check your internet and try again.");
    } finally {
      btn.classList.remove("loading");
    }
  });
}

// ============================================
// Login Form Handler
// ============================================
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const btn = loginForm.querySelector('button[type="submit"]');
    btn.classList.add("loading");

    const formData = new FormData(loginForm);
    const data = {
      email: formData.get("email"),
      password: formData.get("password"),
    };

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (response.ok) {
        // Save token
        localStorage.setItem("authToken", result.token);
        localStorage.setItem("user", JSON.stringify(result.user));

        // Remember me functionality
        if (formData.get("remember")) {
          localStorage.setItem("rememberEmail", data.email);
        } else {
          localStorage.removeItem("rememberEmail");
        }

        // Redirect to dashboard
        window.location.href = "dashboard.html";
      } else {
        showError(
          result.error || "Login failed. Please check your credentials.",
        );
      }
    } catch (error) {
      showError("Connection error. Please check your internet and try again.");
    } finally {
      btn.classList.remove("loading");
    }
  });

  // Pre-fill remembered email
  const rememberedEmail = localStorage.getItem("rememberEmail");
  if (rememberedEmail) {
    document.getElementById("email").value = rememberedEmail;
    document.getElementById("remember").checked = true;
  }
}

// ============================================
// Google Sign In (Placeholder)
// ============================================
function signInWithGoogle() {
  // This would integrate with Google OAuth
  alert("Google Sign In coming soon! Please use email signup for now.");
}

// ============================================
// Helper Functions
// ============================================
function showError(message) {
  // Remove existing alerts
  const existing = document.querySelector(".alert");
  if (existing) existing.remove();

  // Create error alert
  const alert = document.createElement("div");
  alert.className = "alert alert-error";
  alert.textContent = message;

  // Insert at top of form
  const form = document.querySelector(".auth-form");
  form.insertBefore(alert, form.firstChild);

  // Auto-remove after 5 seconds
  setTimeout(() => alert.remove(), 5000);
}

function showSuccess(message) {
  const existing = document.querySelector(".alert");
  if (existing) existing.remove();

  const alert = document.createElement("div");
  alert.className = "alert alert-success";
  alert.textContent = message;

  const form = document.querySelector(".auth-form");
  form.insertBefore(alert, form.firstChild);
}

// ============================================
// Check Auth State
// ============================================
function checkAuth() {
  const token = localStorage.getItem("authToken");
  return !!token;
}

function getUser() {
  const user = localStorage.getItem("user");
  return user ? JSON.parse(user) : null;
}

function logout() {
  localStorage.removeItem("authToken");
  localStorage.removeItem("user");
  window.location.href = "login.html";
}
