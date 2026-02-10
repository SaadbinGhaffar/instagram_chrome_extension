/**
 * Rizz.AI — Popup Script (Dating Edition)
 *
 * Handles settings, personality selection, quick actions,
 * confidence tips, and usage tracking
 */

document.addEventListener("DOMContentLoaded", async () => {
  // DOM Elements
  const apiUrlInput = document.getElementById("apiUrl");
  const enabledToggle = document.getElementById("enabled");
  const saveBtn = document.getElementById("saveBtn");
  const statusDiv = document.getElementById("status");
  const statusText = document.getElementById("status-text");
  const personalityGrid = document.getElementById("personalityGrid");
  const tipText = document.getElementById("tipText");
  const usageCount = document.getElementById("usageCount");
  const usageFill = document.getElementById("usageFill");

  // Confidence tips pool
  const tips = [
    "They're talking to you because they WANT to. You've already passed the first test!",
    "A genuine, slightly imperfect message beats a 'perfect' one every time.",
    "Most people are just as nervous about texting as you are. You're not alone.",
    "Don't put too much pressure on one message. Conversations are marathons, not sprints.",
    "Your unique experiences are what make you interesting. Share them!",
    "One thoughtful message beats five 'hey' messages. Quality over quantity.",
    "Humor is a superpower. Just be genuine and a little playful.",
    "Before sending, read your message as if YOU received it. Would you reply?",
    "The smoothest texter you know was once terrible at it too. Practice makes progress.",
    "Be interested, not interesting. Show genuine curiosity about the other person.",
    "Rejection isn't failure — it's a filter. The right person will love how you communicate.",
  ];

  // Show random tip
  function showRandomTip() {
    const randomTip = tips[Math.floor(Math.random() * tips.length)];
    if (tipText) tipText.textContent = randomTip;
  }
  showRandomTip();

  // Current selected personality
  let selectedPersonality = "warmup";

  // ═══════════════════════════════════════
  // Personality Grid
  // ═══════════════════════════════════════
  if (personalityGrid) {
    personalityGrid.addEventListener("click", (e) => {
      const option = e.target.closest(".p-option");
      if (!option) return;

      const isPro = option.dataset.pro === "true";
      // TODO: Check actual user plan. For now, allow all
      // if (isPro && !userIsPro) {
      //   showStatus("Upgrade to Pro to unlock this mode! 👑", "error");
      //   return;
      // }

      // Deselect all
      personalityGrid.querySelectorAll(".p-option").forEach((p) => {
        p.classList.remove("active");
      });
      // Select clicked
      option.classList.add("active");
      selectedPersonality = option.dataset.personality;
    });
  }

  // ═══════════════════════════════════════
  // Quick Actions
  // ═══════════════════════════════════════
  const iceBreakersBtn = document.getElementById("iceBreakersBtn");
  const coachBtn = document.getElementById("coachBtn");
  const bioBtn = document.getElementById("bioBtn");
  const tipsBtn = document.getElementById("tipsBtn");

  if (iceBreakersBtn) {
    iceBreakersBtn.addEventListener("click", () => {
      showStatus(
        "💡 Open an Instagram DM and click the 💕 button to use Ice Breakers!",
        "success",
      );
    });
  }

  if (coachBtn) {
    coachBtn.addEventListener("click", () => {
      showStatus(
        "💡 Open an Instagram DM with some messages to get coaching!",
        "success",
      );
    });
  }

  if (bioBtn) {
    bioBtn.addEventListener("click", async () => {
      showStatus("📝 Generating bio suggestions...", "success");
      try {
        const apiUrl = apiUrlInput.value.trim() || "http://localhost:3000";
        const response = await fetch(`${apiUrl}/generate-bio`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            personality: selectedPersonality,
            lookingFor: "genuine connections",
          }),
        });

        if (response.ok) {
          const data = await response.json();
          const biosText = data.bios.map((b, i) => `${i + 1}. ${b}`).join("\n");
          showStatus(
            "📝 Bio suggestions generated! Check console for full list.",
            "success",
          );
          console.log("Generated bios:", data.bios);
        }
      } catch (error) {
        showStatus("Failed to generate bios. Is the backend running?", "error");
      }
    });
  }

  if (tipsBtn) {
    tipsBtn.addEventListener("click", () => {
      showRandomTip();
      showStatus("💪 New confidence tip loaded!", "success");
    });
  }

  // ═══════════════════════════════════════
  // Settings Management
  // ═══════════════════════════════════════
  async function loadSettings() {
    try {
      const response = await chrome.runtime.sendMessage({
        type: "GET_SETTINGS",
      });

      if (response.success && response.data) {
        const settings = response.data;
        apiUrlInput.value = settings.apiUrl || "http://localhost:3000";
        selectedPersonality = settings.personality || "warmup";
        enabledToggle.checked = settings.enabled !== false;

        // Set active personality in grid
        personalityGrid.querySelectorAll(".p-option").forEach((p) => {
          p.classList.toggle(
            "active",
            p.dataset.personality === selectedPersonality,
          );
        });
      }
    } catch (error) {
      console.error("Failed to load settings:", error);
    }
  }

  async function saveSettings() {
    const settings = {
      apiUrl: apiUrlInput.value.trim() || "http://localhost:3000",
      personality: selectedPersonality,
      enabled: enabledToggle.checked,
    };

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
        showStatus("Settings saved! 💕", "success");
        testApiConnection(settings.apiUrl);
      } else {
        throw new Error(response.error || "Failed to save");
      }
    } catch (error) {
      console.error("Failed to save settings:", error);
      showStatus("Failed to save settings", "error");
    }
  }

  function isValidUrl(string) {
    try {
      const url = new URL(string);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }

  async function testApiConnection(apiUrl) {
    try {
      const response = await fetch(`${apiUrl}/health`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      if (response.ok) {
        const data = await response.json();
        showStatus(`✓ Connected to ${data.app || "Rizz.AI"}`, "success");
      } else {
        showStatus("⚠ API not responding. Start the backend first.", "error");
      }
    } catch {
      showStatus(
        "⚠ Cannot reach API. Make sure the backend is running.",
        "error",
      );
    }
  }

  function showStatus(message, type) {
    statusText.textContent = message;
    statusDiv.className = `status ${type}`;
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
