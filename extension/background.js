/**
 * Instagram AI Copilot - Background Service Worker
 *
 * Handles communication between content script and external API.
 * This runs as a service worker in Chrome Extension Manifest v3.
 */

// Default settings
const DEFAULT_SETTINGS = {
  apiUrl: "http://localhost:3000",
  personality: "neutral",
  enabled: true,
};

/**
 * Initialize settings on installation
 */
chrome.runtime.onInstalled.addListener(async () => {
  console.log("Instagram AI Copilot installed!");

  // Set default settings
  const existingSettings = await chrome.storage.sync.get("settings");
  if (!existingSettings.settings) {
    await chrome.storage.sync.set({ settings: DEFAULT_SETTINGS });
    console.log("Default settings initialized");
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
      .then((result) =>
        sendResponse({
          success: true,
          data: result.settings || DEFAULT_SETTINGS,
        }),
      )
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
        personality: personality || settings.personality,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.error || `API request failed: ${response.status}`,
      );
    }

    const responseData = await response.json();
    return responseData.replies;
  } catch (error) {
    console.error("API call failed:", error);
    throw new Error(`Failed to generate replies: ${error.message}`);
  }
}
