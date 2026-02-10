/**
 * Rizz.AI — Background Service Worker
 *
 * Handles communication between content script and the API.
 * This runs as a service worker in Chrome Extension Manifest v3.
 */

// Valid dating personality modes
const VALID_PERSONALITIES = [
  "warmup",
  "smooth",
  "chill", // Free
  "flirty",
  "bold",
  "witty",
  "deep",
  "rizz", // Pro
];

// Default settings
const DEFAULT_SETTINGS = {
  apiUrl: "http://localhost:3000",
  personality: "warmup",
  enabled: true,
};

/**
 * Initialize settings on installation
 */
chrome.runtime.onInstalled.addListener(async () => {
  console.log("💕 Rizz.AI — Dating Coach installed!");

  // Set default settings or migrate old ones
  const existingSettings = await chrome.storage.sync.get("settings");
  if (!existingSettings.settings) {
    await chrome.storage.sync.set({ settings: DEFAULT_SETTINGS });
    console.log("Default settings initialized");
  } else {
    // Migrate old personality values to new dating ones
    const current = existingSettings.settings;
    if (!VALID_PERSONALITIES.includes(current.personality)) {
      current.personality = "warmup";
      await chrome.storage.sync.set({ settings: current });
      console.log("Migrated personality to 'warmup'");
    }
  }
});

/**
 * Handle messages from content script
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === "GENERATE_REPLY") {
    handleGenerateReply(request.data)
      .then((response) => sendResponse({ success: true, data: response }))
      .catch((error) => sendResponse({ success: false, error: error.message }));

    // Return true to indicate async response
    return true;
  }

  if (request.type === "GET_SETTINGS") {
    chrome.storage.sync
      .get("settings")
      .then((result) => {
        const settings = result.settings || DEFAULT_SETTINGS;
        // Always ensure personality is valid
        if (!VALID_PERSONALITIES.includes(settings.personality)) {
          settings.personality = "warmup";
        }
        sendResponse({ success: true, data: settings });
      })
      .catch((error) => sendResponse({ success: false, error: error.message }));

    return true;
  }

  if (request.type === "SAVE_SETTINGS") {
    chrome.storage.sync
      .set({ settings: request.data })
      .then(() => sendResponse({ success: true }))
      .catch((error) => sendResponse({ success: false, error: error.message }));

    return true;
  }
});

/**
 * Call the backend API to generate replies
 */
async function handleGenerateReply(data) {
  const { conversation, personality } = data;

  // Get API URL from settings
  const result = await chrome.storage.sync.get("settings");
  const settings = result.settings || DEFAULT_SETTINGS;

  const apiUrl = `${settings.apiUrl}/generate-reply`;

  try {
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        conversation,
        personality: VALID_PERSONALITIES.includes(personality)
          ? personality
          : VALID_PERSONALITIES.includes(settings.personality)
            ? settings.personality
            : "warmup",
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.error || `API request failed: ${response.status}`,
      );
    }

    const responseData = await response.json();
    // Return full response including tip
    return { replies: responseData.replies, tip: responseData.tip };
  } catch (error) {
    console.error("API call failed:", error);
    throw new Error(`Failed to generate replies: ${error.message}`);
  }
}
