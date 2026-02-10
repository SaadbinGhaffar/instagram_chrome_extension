/**
 * Rizz.AI — Content Script (Dating Edition)
 *
 * This script runs on Instagram web pages and:
 * 1. Detects the DM interface
 * 2. Injects the Rizz.AI button
 * 3. Extracts conversation messages
 * 4. Displays AI-generated reply suggestions with confidence levels
 */

(function () {
  "use strict";

  // ============================================
  // CONFIGURATION
  // ============================================

  const CONFIG = {
    // Number of messages to extract (max)
    maxMessages: 10,
    // Debounce delay for DOM mutations (ms)
    observerDebounce: 500,
    // Retry interval for finding elements (ms)
    retryInterval: 1000,
    // Max retries for finding elements
    maxRetries: 30,
  };

  // ============================================
  // STATE
  // ============================================

  let isInitialized = false;
  let currentChatContainer = null;
  let suggestButton = null;
  let suggestionsContainer = null;
  let observerTimeout = null;

  // ============================================
  // DOM SELECTORS (Flexible to handle Instagram changes)
  // ============================================

  /**
   * Gets potential selectors for finding the message input
   * Instagram frequently changes class names, so we use multiple strategies
   */
  function getMessageInputSelectors() {
    return [
      // Textarea for typing
      'div[role="textbox"][contenteditable="true"]',
      'textarea[placeholder*="Message"]',
      'textarea[placeholder*="message"]',
      'div[aria-label*="Message"]',
      // More generic selectors as fallback
      "form textarea",
      '[data-lexical-editor="true"]',
    ];
  }

  /**
   * Gets potential selectors for the message container
   */
  function getMessageContainerSelectors() {
    return [
      // Main message list container
      'div[role="grid"]',
      'div[role="list"]',
      // DM-specific selectors
      'section[role="main"] > div > div > div',
      "main section > div",
    ];
  }

  /**
   * Gets potential selectors for individual messages
   */
  function getMessageSelectors() {
    return [
      // Row-based messages
      'div[role="row"]',
      'div[role="listitem"]',
      // Generic message containers
      '[class*="message"]',
    ];
  }

  // ============================================
  // DOM UTILITIES
  // ============================================

  /**
   * Find an element using multiple selector strategies
   */
  function findElement(selectors, parent = document) {
    for (const selector of selectors) {
      try {
        const element = parent.querySelector(selector);
        if (element) return element;
      } catch (e) {
        // Invalid selector, continue to next
      }
    }
    return null;
  }

  /**
   * Find all elements using multiple selector strategies
   */
  function findAllElements(selectors, parent = document) {
    for (const selector of selectors) {
      try {
        const elements = parent.querySelectorAll(selector);
        if (elements.length > 0) return Array.from(elements);
      } catch (e) {
        // Invalid selector, continue to next
      }
    }
    return [];
  }

  /**
   * Check if we're in the DM section
   */
  function isInDMSection() {
    const url = window.location.href;
    return url.includes("/direct/") || url.includes("/d/");
  }

  /**
   * Wait for an element to appear
   */
  function waitForElement(selectors, maxRetries = CONFIG.maxRetries) {
    return new Promise((resolve, reject) => {
      let retries = 0;

      const check = () => {
        const element = findElement(selectors);
        if (element) {
          resolve(element);
          return;
        }

        retries++;
        if (retries >= maxRetries) {
          reject(new Error("Element not found"));
          return;
        }

        setTimeout(check, CONFIG.retryInterval);
      };

      check();
    });
  }

  // ============================================
  // MESSAGE EXTRACTION - Robust Multi-Strategy
  // ============================================

  /**
   * Extract messages from the conversation using multiple strategies
   * Returns an array of { role: 'me' | 'user', content: string }
   */
  function extractMessages() {
    console.log("AI Copilot: Starting message extraction...");

    let messages = [];

    // Strategy 1: Find messages by looking for the main chat thread container
    messages = extractMessagesStrategy1();

    if (messages.length === 0) {
      console.log("AI Copilot: Strategy 1 failed, trying Strategy 2...");
      messages = extractMessagesStrategy2();
    }

    if (messages.length === 0) {
      console.log("AI Copilot: Strategy 2 failed, trying Strategy 3...");
      messages = extractMessagesStrategy3();
    }

    console.log(`AI Copilot: Extracted ${messages.length} messages:`, messages);

    // Return last N messages, deduplicated
    const relevantMessages = messages.slice(-CONFIG.maxMessages);
    return deduplicateMessages(relevantMessages);
  }

  /**
   * Strategy 1: Find messages in the main scrollable chat area
   * Instagram uses a scrollable div with message rows
   */
  function extractMessagesStrategy1() {
    const messages = [];

    // Look for the main message thread - typically a scrollable container
    const scrollContainers = document.querySelectorAll(
      '[role="main"] [style*="overflow"]',
    );

    for (const container of scrollContainers) {
      // Find all potential message bubbles
      // Instagram messages are typically in divs with specific padding/styling
      const allDivs = container.querySelectorAll("div");

      for (const div of allDivs) {
        // Check if this div looks like a message bubble
        if (isMessageBubble(div)) {
          const text = getCleanTextContent(div);
          if (text && text.length > 0 && text.length < 1000) {
            const role = determineMessageRoleAdvanced(div);
            messages.push({ role, content: text });
          }
        }
      }
    }

    return messages;
  }

  /**
   * Strategy 2: Find messages by looking for specific Instagram patterns
   */
  function extractMessagesStrategy2() {
    const messages = [];

    // Instagram DMs are typically in the main section
    const mainSection =
      document.querySelector('section[role="main"]') ||
      document.querySelector("main") ||
      document.querySelector('[role="main"]');

    if (!mainSection) return messages;

    // Find message-like elements: spans with text inside styled containers
    const potentialMessages = mainSection.querySelectorAll(
      'div > div > span, div[dir="auto"]',
    );

    for (const element of potentialMessages) {
      const text = element.textContent?.trim();

      // Skip empty, too short, or too long
      if (!text || text.length < 1 || text.length > 1000) continue;

      // Skip UI elements
      if (isUIElement(text)) continue;

      // Skip if parent is likely a button or interactive element
      if (element.closest('button, a, [role="button"]')) continue;

      // Check if this looks like a message container
      const messageContainer = findMessageContainer(element);
      if (messageContainer) {
        const role = determineMessageRoleAdvanced(messageContainer);
        messages.push({ role, content: text });
      }
    }

    return messages;
  }

  /**
   * Strategy 3: Most aggressive - scan all text nodes
   */
  function extractMessagesStrategy3() {
    const messages = [];

    // Find the chat area by looking for the input area and going to siblings
    const inputArea = findElement(getMessageInputSelectors());
    if (!inputArea) return messages;

    // Navigate up to find the chat container
    let chatContainer = inputArea;
    for (let i = 0; i < 10; i++) {
      if (chatContainer.parentElement) {
        chatContainer = chatContainer.parentElement;
      }
    }

    // Collect all visible text that looks like messages
    const seenTexts = new Set();
    const walker = document.createTreeWalker(
      chatContainer,
      NodeFilter.SHOW_TEXT,
      null,
      false,
    );

    let node;
    while ((node = walker.nextNode())) {
      const text = node.textContent?.trim();

      // Filter criteria
      if (!text || text.length < 2 || text.length > 1000) continue;
      if (seenTexts.has(text)) continue;
      if (isUIElement(text)) continue;

      // Find the containing element
      const container = node.parentElement;
      if (!container) continue;

      // Skip if it's part of our injected UI
      if (container.closest("#ai-copilot-wrapper")) continue;

      // Skip if it's in a button or link
      if (container.closest('button, a[href], [role="button"]')) continue;

      // Check if the text is substantial enough to be a message
      const words = text.split(/\s+/).length;
      if (words >= 1 && !isDateOrTimeText(text)) {
        seenTexts.add(text);
        const role = determineMessageRoleAdvanced(container);
        messages.push({ role, content: text });
      }
    }

    return messages;
  }

  /**
   * Check if a div looks like a message bubble
   */
  function isMessageBubble(element) {
    const style = window.getComputedStyle(element);

    // Message bubbles typically have:
    // - Background color
    // - Border radius
    // - Padding
    const hasBg =
      style.backgroundColor !== "rgba(0, 0, 0, 0)" &&
      style.backgroundColor !== "transparent";
    const hasRadius = parseFloat(style.borderRadius) > 0;
    const hasPadding =
      parseFloat(style.padding) > 0 || parseFloat(style.paddingLeft) > 0;

    // Also check if it has text content but minimal children
    const hasText = element.textContent?.trim().length > 0;
    const isLeafLike = element.querySelectorAll("*").length < 10;

    return hasText && isLeafLike && (hasBg || hasRadius || hasPadding);
  }

  /**
   * Find the message container for a text element
   */
  function findMessageContainer(element) {
    let current = element;

    // Walk up the DOM to find a container that looks like a message
    for (let i = 0; i < 8; i++) {
      if (!current.parentElement) break;
      current = current.parentElement;

      // Check if this looks like a message container
      const style = window.getComputedStyle(current);
      const hasBg =
        style.backgroundColor !== "rgba(0, 0, 0, 0)" &&
        style.backgroundColor !== "transparent";
      const hasRadius = parseFloat(style.borderRadius) > 8;

      if (hasBg || hasRadius) {
        return current;
      }
    }

    return element.parentElement;
  }

  /**
   * Advanced role detection using multiple signals
   */
  function determineMessageRoleAdvanced(element) {
    // Signal 1: Check position/alignment
    const rect = element.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const elementCenter = rect.left + rect.width / 2;

    // If element is more than 60% to the right of the viewport, it's likely "me"
    if (elementCenter > viewportWidth * 0.6) {
      return "me";
    }

    // Signal 2: Check flex alignment
    let current = element;
    for (let i = 0; i < 5; i++) {
      if (!current) break;
      const style = window.getComputedStyle(current);

      if (
        style.justifyContent === "flex-end" ||
        style.alignItems === "flex-end" ||
        style.marginLeft === "auto"
      ) {
        return "me";
      }

      if (
        style.justifyContent === "flex-start" ||
        style.alignItems === "flex-start" ||
        style.marginRight === "auto"
      ) {
        return "user";
      }

      current = current.parentElement;
    }

    // Signal 3: Check background color
    const style = window.getComputedStyle(element);
    const bgColor = style.backgroundColor;

    // Instagram's blue for sent messages
    if (
      bgColor.includes("0, 149, 246") ||
      bgColor.includes("rgb(0, 149, 246)") ||
      bgColor.includes("59, 130, 246") ||
      bgColor.includes("99, 102, 241")
    ) {
      return "me";
    }

    // Gray/light colors for received messages
    if (
      bgColor.includes("239, 239, 239") ||
      bgColor.includes("38, 38, 38") ||
      bgColor.includes("54, 54, 54")
    ) {
      return "user";
    }

    // Signal 4: Check if it's on the right side of parent
    const parent = element.parentElement;
    if (parent) {
      const parentRect = parent.getBoundingClientRect();
      const parentCenter = parentRect.left + parentRect.width / 2;

      if (rect.left > parentCenter) {
        return "me";
      }
    }

    // Default to user (other person)
    return "user";
  }

  /**
   * Get clean text content from an element
   */
  function getCleanTextContent(element) {
    // Get direct text, handling nested elements carefully
    let text = "";

    for (const child of element.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        text += child.textContent;
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        // Skip buttons, links, and our UI
        const tagName = child.tagName?.toLowerCase();
        if (
          !["button", "a", "svg", "img"].includes(tagName) &&
          !child.id?.includes("ai-copilot")
        ) {
          text += child.textContent;
        }
      }
    }

    return cleanMessageContent(text);
  }

  /**
   * Check if text is a UI element (not a message)
   */
  function isUIElement(text) {
    const uiPatterns = [
      /^(like|liked|unlike)$/i,
      /^(reply|replied|replying)$/i,
      /^(share|shared|send|sent)$/i,
      /^(seen|delivered|active)$/i,
      /^typing\.\.\.$/i,
      /^(message|messages?)$/i,
      /^(follow|following|followers?)$/i,
      /^(mute|unmute|block|report)$/i,
      /^(audio|video|voice|call)$/i,
      /^(photo|image|sticker|gif)$/i,
      /^view (profile|story)$/i,
      /^(search|new message)$/i,
      /^\d+[mhd]?\s*(ago)?$/i, // Time indicators like "2m ago", "1h"
      /^(just now|now|online)$/i,
      /^@\w+$/, // Just a username mention
    ];

    const trimmed = text.trim().toLowerCase();

    // Skip very short strings that are likely UI
    if (trimmed.length <= 2) return true;

    return uiPatterns.some((pattern) => pattern.test(trimmed));
  }

  /**
   * Check if text is a date or time indicator
   */
  function isDateOrTimeText(text) {
    const datePatterns = [
      /^\d{1,2}:\d{2}\s?(AM|PM)?$/i,
      /^(today|yesterday|monday|tuesday|wednesday|thursday|friday|saturday|sunday)/i,
      /^\d{1,2}\/\d{1,2}\/\d{2,4}$/,
      /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+\d/i,
      /^\d+\s*(minute|hour|day|week|month|year)s?\s*ago$/i,
      /^(just now|now|active \d+)$/i,
    ];

    return datePatterns.some((pattern) => pattern.test(text.trim()));
  }

  /**
   * Clean message content
   */
  function cleanMessageContent(text) {
    if (!text) return null;

    // Remove excessive whitespace
    let cleaned = text.replace(/\s+/g, " ").trim();

    // Remove common UI elements text
    if (isUIElement(cleaned)) {
      return null;
    }

    // Skip date/time
    if (isDateOrTimeText(cleaned)) {
      return null;
    }

    return cleaned.length > 0 ? cleaned : null;
  }

  /**
   * Deduplicate consecutive identical messages
   */
  function deduplicateMessages(messages) {
    const seen = new Set();
    return messages.filter((msg) => {
      const key = msg.content.toLowerCase().trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  // ============================================
  // UI COMPONENTS
  // ============================================

  /**
   * Create and inject the AI Suggest button
   */
  function createSuggestButton() {
    // Remove existing button if any
    if (suggestButton) {
      suggestButton.remove();
    }

    suggestButton = document.createElement("button");
    suggestButton.id = "ai-copilot-suggest-btn";
    suggestButton.className = "ai-copilot-btn";
    suggestButton.innerHTML = "💕 Rizz.AI";
    suggestButton.title = "Get AI-powered dating reply suggestions";

    suggestButton.addEventListener("click", handleSuggestClick);

    return suggestButton;
  }

  /**
   * Create the suggestions container
   */
  function createSuggestionsContainer() {
    // Remove existing container if any
    if (suggestionsContainer) {
      suggestionsContainer.remove();
    }

    suggestionsContainer = document.createElement("div");
    suggestionsContainer.id = "ai-copilot-suggestions";
    suggestionsContainer.className = "ai-copilot-suggestions hidden";

    return suggestionsContainer;
  }

  /**
   * Inject UI components into the page
   * Uses a floating approach to avoid interfering with Instagram's input
   */
  function injectUI(inputElement) {
    // Remove any existing wrapper first
    const existingWrapper = document.getElementById("ai-copilot-wrapper");
    if (existingWrapper) {
      existingWrapper.remove();
    }

    // Create a floating wrapper that sits outside Instagram's form
    const wrapper = document.createElement("div");
    wrapper.id = "ai-copilot-wrapper";
    wrapper.className = "ai-copilot-wrapper";

    // Add button and suggestions container
    wrapper.appendChild(createSuggestButton());
    wrapper.appendChild(createSuggestionsContainer());

    // Append to body as a floating element instead of inline
    document.body.appendChild(wrapper);

    // Position near the input element
    positionWrapper(inputElement, wrapper);

    // Update position on scroll and resize
    const updatePosition = () => positionWrapper(inputElement, wrapper);
    window.addEventListener("scroll", updatePosition, { passive: true });
    window.addEventListener("resize", updatePosition, { passive: true });

    // Also update periodically in case Instagram moves things around
    setInterval(updatePosition, 2000);

    return true;
  }

  /**
   * Position the wrapper near the input element
   */
  function positionWrapper(inputElement, wrapper) {
    if (!inputElement || !wrapper) return;

    try {
      const rect = inputElement.getBoundingClientRect();
      const scrollTop =
        window.pageYOffset || document.documentElement.scrollTop;
      const scrollLeft =
        window.pageXOffset || document.documentElement.scrollLeft;

      // Position above the input, aligned to left
      wrapper.style.position = "fixed";
      wrapper.style.bottom = `${window.innerHeight - rect.top + 10}px`;
      wrapper.style.left = `${rect.left}px`;
      wrapper.style.zIndex = "999999";
    } catch (e) {
      console.warn("Could not position AI Copilot wrapper:", e);
    }
  }

  /**
   * Show loading state
   */
  function showLoading() {
    if (suggestButton) {
      suggestButton.disabled = true;
      suggestButton.innerHTML =
        '<span class="ai-copilot-spinner"></span> Crafting replies...';
    }

    if (suggestionsContainer) {
      suggestionsContainer.classList.remove("hidden");
      suggestionsContainer.innerHTML = `
        <div class="ai-copilot-loading">
          <div class="ai-copilot-spinner"></div>
          <span class="ai-copilot-loading-text">💕 Reading conversation & crafting perfect replies...</span>
        </div>
      `;
    }
  }

  /**
   * Show error state
   */
  function showError(message) {
    if (suggestButton) {
      suggestButton.disabled = false;
      suggestButton.innerHTML = "💕 Rizz.AI";
    }

    if (suggestionsContainer) {
      suggestionsContainer.classList.remove("hidden");
      suggestionsContainer.innerHTML = `
        <div class="ai-copilot-error">
          <span>⚠️ ${message}</span>
          <button class="ai-copilot-retry-btn" onclick="document.getElementById('ai-copilot-suggest-btn').click()">
            Try Again
          </button>
        </div>
      `;
    }
  }

  /**
   * Display reply suggestions with confidence levels and tip
   */
  function showSuggestions(data) {
    // Support both old format (array) and new format (object with replies & tip)
    const replies = Array.isArray(data) ? data : data.replies;
    const tip = Array.isArray(data) ? null : data?.tip;

    if (suggestButton) {
      suggestButton.disabled = false;
      suggestButton.innerHTML = "💕 Rizz.AI";
    }

    if (!suggestionsContainer) return;

    const confidenceLevels = [
      { label: "😊 Safe", desc: "Easy to send when you're nervous" },
      { label: "💪 Confident", desc: "Shows more personality" },
      { label: "🔥 Bold", desc: "Could create a real spark" },
    ];

    suggestionsContainer.classList.remove("hidden");
    suggestionsContainer.innerHTML = `
      <div class="ai-copilot-header">
        <div class="ai-copilot-header-left">
          <span>💕 Rizz.AI Suggestions</span>
        </div>
        <button class="ai-copilot-close-btn" id="ai-copilot-close">&times;</button>
      </div>
      <div class="ai-copilot-replies">
        ${replies
          .map(
            (reply, index) => `
          <button class="ai-copilot-reply" data-index="${index}">
            <span class="reply-label">${confidenceLevels[index]?.label || `Option ${index + 1}`}</span>
            ${escapeHtml(reply)}
          </button>
        `,
          )
          .join("")}
      </div>
      ${
        tip
          ? `
        <div class="ai-copilot-tip">
          <span class="ai-copilot-tip-icon">${tip.emoji || "💡"}</span>
          <div><strong>${tip.title || "Tip"}:</strong> ${escapeHtml(tip.tip || "")}</div>
        </div>
      `
          : ""
      }
    `;

    // Add event listeners
    const closeBtn = suggestionsContainer.querySelector("#ai-copilot-close");
    if (closeBtn) {
      closeBtn.addEventListener("click", hideSuggestions);
    }

    const replyButtons =
      suggestionsContainer.querySelectorAll(".ai-copilot-reply");
    replyButtons.forEach((btn, index) => {
      btn.addEventListener("click", () => insertReply(replies[index]));
    });
  }

  /**
   * Hide suggestions container
   */
  function hideSuggestions() {
    if (suggestionsContainer) {
      suggestionsContainer.classList.add("hidden");
      suggestionsContainer.innerHTML = "";
    }
  }

  /**
   * Escape HTML to prevent XSS
   */
  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  // ============================================
  // MESSAGE INPUT HANDLING
  // ============================================

  /**
   * Insert reply into the message input
   */
  function insertReply(text) {
    const inputSelectors = getMessageInputSelectors();
    const input = findElement(inputSelectors);

    if (!input) {
      console.error("Could not find message input");
      return;
    }

    // Handle different input types
    if (input.tagName === "TEXTAREA" || input.tagName === "INPUT") {
      // Regular input element
      input.value = text;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    } else if (
      input.contentEditable === "true" ||
      input.getAttribute("contenteditable") === "true"
    ) {
      // ContentEditable div (modern Instagram uses this)
      input.focus();

      // Clear existing content
      input.innerHTML = "";

      // Insert text
      document.execCommand("insertText", false, text);

      // Trigger input event
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }

    // Focus the input
    input.focus();

    // Hide suggestions after inserting
    hideSuggestions();
  }

  // ============================================
  // MAIN HANDLERS
  // ============================================

  /**
   * Handle AI Suggest button click
   */
  async function handleSuggestClick() {
    showLoading();

    try {
      // Extract conversation messages
      const messages = extractMessages();

      // Log for debugging
      console.log(
        "AI Copilot: Sending messages to API:",
        JSON.stringify(messages, null, 2),
      );

      if (messages.length === 0) {
        showError(
          "No messages found. Make sure you're in an active conversation with visible messages.",
        );
        return;
      }

      // Show how many messages were found
      console.log(`AI Copilot: Found ${messages.length} messages to analyze`);

      // Get current settings
      const settingsResponse = await chrome.runtime.sendMessage({
        type: "GET_SETTINGS",
      });
      const personality = settingsResponse.data?.personality || "warmup";

      // Request AI suggestions
      const response = await chrome.runtime.sendMessage({
        type: "GENERATE_REPLY",
        data: {
          conversation: messages,
          personality,
        },
      });

      if (!response.success) {
        throw new Error(response.error || "Failed to generate replies");
      }

      // Handle both old format (array) and new format (object with replies & tip)
      const responseData = response.data;
      const replies =
        responseData?.replies ||
        (Array.isArray(responseData) ? responseData : null);

      if (!replies || !Array.isArray(replies) || replies.length === 0) {
        throw new Error("No suggestions received");
      }

      showSuggestions(responseData);
    } catch (error) {
      console.error("Error generating suggestions:", error);
      showError(error.message || "Failed to generate suggestions");
    }
  }

  // ============================================
  // INITIALIZATION
  // ============================================

  /**
   * Initialize the extension on the page
   */
  async function initialize() {
    if (isInitialized) return;

    // Only run on DM pages
    if (!isInDMSection()) {
      return;
    }

    console.log("Rizz.AI: Initializing...");

    try {
      // Wait for message input to appear
      const inputSelectors = getMessageInputSelectors();
      const input = await waitForElement(inputSelectors);

      // Inject UI components
      const success = injectUI(input);

      if (success) {
        isInitialized = true;
        console.log("💕 Rizz.AI: Ready! Go get 'em!");
      }
    } catch (error) {
      console.warn("Instagram AI Copilot: Failed to initialize", error);
    }
  }

  /**
   * Reset initialization when navigating between chats
   */
  function resetUI() {
    isInitialized = false;

    // Remove existing UI elements
    const wrapper = document.getElementById("ai-copilot-wrapper");
    if (wrapper) {
      wrapper.remove();
    }

    suggestButton = null;
    suggestionsContainer = null;
  }

  /**
   * Set up mutation observer to detect page changes
   */
  function setupObserver() {
    const observer = new MutationObserver((mutations) => {
      // Debounce observer callbacks
      if (observerTimeout) {
        clearTimeout(observerTimeout);
      }

      observerTimeout = setTimeout(() => {
        // Check if we're in DM section
        if (isInDMSection()) {
          // Check if our UI still exists
          const wrapper = document.getElementById("ai-copilot-wrapper");
          if (!wrapper) {
            resetUI();
            initialize();
          }
        } else {
          // Not in DM section, cleanup
          resetUI();
        }
      }, CONFIG.observerDebounce);
    });

    // Observe the entire body for changes
    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  /**
   * Handle URL changes (Instagram is a SPA)
   */
  function setupURLListener() {
    let lastURL = window.location.href;

    // Use popstate for back/forward navigation
    window.addEventListener("popstate", () => {
      if (window.location.href !== lastURL) {
        lastURL = window.location.href;
        resetUI();
        setTimeout(initialize, 500);
      }
    });

    // Also check periodically for URL changes (catches all navigation)
    setInterval(() => {
      if (window.location.href !== lastURL) {
        lastURL = window.location.href;
        resetUI();
        setTimeout(initialize, 500);
      }
    }, 1000);
  }

  // ============================================
  // START
  // ============================================

  // Initial setup
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      setupObserver();
      setupURLListener();
      initialize();
    });
  } else {
    setupObserver();
    setupURLListener();
    initialize();
  }
})();
