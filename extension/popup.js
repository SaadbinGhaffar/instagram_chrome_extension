/**
 * Instagram AI Copilot - Popup Script
 *
 * Handles settings management for the popup UI
 */

document.addEventListener("DOMContentLoaded", async () => {
  // DOM Elements
  const apiUrlInput = document.getElementById("apiUrl");
  const personalitySelect = document.getElementById("personality");
  const enabledToggle = document.getElementById("enabled");
  const saveBtn = document.getElementById("saveBtn");
  const statusDiv = document.getElementById("status");
  const statusText = document.getElementById("status-text");

  // Load saved settings
  async function loadSettings() {
    try {
      const response = await chrome.runtime.sendMessage({
        type: "GET_SETTINGS",
      });

      if (response.success && response.data) {
        const settings = response.data;
        apiUrlInput.value = settings.apiUrl || "http://localhost:3000";
        personalitySelect.value = settings.personality || "neutral";
        enabledToggle.checked = settings.enabled !== false;
      }
    } catch (error) {
      console.error("Failed to load settings:", error);
      showStatus("Failed to load settings", "error");
    }
  }

  // Save settings
  async function saveSettings() {
    const settings = {
      apiUrl: apiUrlInput.value.trim() || "http://localhost:3000",
      personality: personalitySelect.value,
      enabled: enabledToggle.checked,
    };

    // Validate API URL
    if (!isValidUrl(settings.apiUrl)) {
      showStatus("Please enter a valid API URL", "error");
      return;
    }

    try {
      const response = await chrome.runtime.sendMessage({
        type: "SAVE_SETTINGS",
        data: settings,
      });

      if (response.success) {
        showStatus("Settings saved successfully!", "success");

        // Test API connection
        testApiConnection(settings.apiUrl);
      } else {
        throw new Error(response.error || "Failed to save");
      }
    } catch (error) {
      console.error("Failed to save settings:", error);
      showStatus("Failed to save settings", "error");
    }
  }

  // Validate URL format
  function isValidUrl(string) {
    try {
      const url = new URL(string);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }

  // Test API connection
  async function testApiConnection(apiUrl) {
    try {
      const response = await fetch(`${apiUrl}/health`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      if (response.ok) {
        showStatus("✓ Connected to API", "success");
      } else {
        showStatus(
          "⚠ API not responding. Make sure the backend is running.",
          "error",
        );
      }
    } catch (error) {
      showStatus(
        "⚠ Cannot reach API. Make sure the backend is running.",
        "error",
      );
    }
  }

  // Show status message
  function showStatus(message, type) {
    statusText.textContent = message;
    statusDiv.className = `status ${type}`;

    // Auto-hide success messages
    if (type === "success") {
      setTimeout(() => {
        statusDiv.classList.add("hidden");
      }, 3000);
    }
  }

  // Event listeners
  saveBtn.addEventListener("click", saveSettings);

  // Load settings on popup open
  await loadSettings();
});
