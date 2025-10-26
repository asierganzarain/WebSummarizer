console.log('WebSummarizer content script loaded');

// Create and inject the Summarize button
function createSummarizeButton() {
  // Check if button already exists
  if (document.getElementById('websummarizer-btn')) {
    return;
  }

  const button = document.createElement('button');
  button.id = 'websummarizer-btn';
  button.textContent = 'Summarize';
  button.className = 'websummarizer-button';

  // Add click event listener
  button.addEventListener('click', () => {
    button.textContent = 'Summarizing...';
    button.disabled = true;

    // Extract page content
    const pageContent = extractPageContent();

    // Send message to background script
    chrome.runtime.sendMessage({
      action: 'summarize',
      content: pageContent,
      url: window.location.href,
      title: document.title
    }, (response) => {
      button.textContent = 'Summarize';
      button.disabled = false;

      if (response && response.success) {
        // Increment counter
        chrome.storage.local.get(['summaryCount'], (result) => {
          const count = (result.summaryCount || 0) + 1;
          chrome.storage.local.set({ summaryCount: count });
        });

        // Show success notification
        showNotification('Summary generated! Click the extension icon to view.', 'success');
      } else {
        // Show error notification
        const errorMsg = response?.error || 'Failed to generate summary';
        showNotification(errorMsg, 'error');
      }
    });
  });

  document.body.appendChild(button);
}

// Extract meaningful content from the page
function extractPageContent() {
  // Get main text content, excluding scripts and styles
  const clonedDoc = document.cloneNode(true);

  // Remove script, style, and other non-content elements
  const elementsToRemove = clonedDoc.querySelectorAll('script, style, noscript, iframe, nav, footer, header');
  elementsToRemove.forEach(el => el.remove());

  // Get text content
  let content = clonedDoc.body ? clonedDoc.body.innerText : '';

  // Clean up extra whitespace
  content = content.replace(/\s+/g, ' ').trim();

  // Limit content length (first 5000 characters for better processing)
  return content.substring(0, 5000);
}

// Show notification to user
function showNotification(message, type = 'info') {
  // Remove existing notification if any
  const existingNotif = document.getElementById('websummarizer-notification');
  if (existingNotif) {
    existingNotif.remove();
  }

  const notification = document.createElement('div');
  notification.id = 'websummarizer-notification';
  notification.className = `websummarizer-notification websummarizer-notification-${type}`;
  notification.textContent = message;

  document.body.appendChild(notification);

  // Auto-remove after 5 seconds
  setTimeout(() => {
    notification.classList.add('websummarizer-notification-fade');
    setTimeout(() => notification.remove(), 300);
  }, 5000);
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', createSummarizeButton);
} else {
  createSummarizeButton();
}
