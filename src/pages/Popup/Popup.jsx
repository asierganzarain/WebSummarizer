import React, { useState, useEffect } from 'react';
import './Popup.css';

const Popup = () => {
  const [apiKey, setApiKey] = useState('');
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const [summary, setSummary] = useState('');
  const [highlights, setHighlights] = useState([]);
  const [pageTitle, setPageTitle] = useState('');
  const [pageUrl, setPageUrl] = useState('');
  const [summaryCount, setSummaryCount] = useState(0);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    // Load API key status
    chrome.runtime.sendMessage({ action: 'getApiKey' }, (response) => {
      if (response && response.success) {
        setHasApiKey(!!response.apiKey);
        setApiKey(response.apiKey || '');
      }
    });

    // Load latest summary
    chrome.runtime.sendMessage({ action: 'getSummary' }, (response) => {
      setLoading(false);
      if (response && response.success) {
        const data = response.data;
        setSummary(data.latestSummary || '');
        setHighlights(data.latestHighlights || []);
        setPageTitle(data.latestTitle || '');
        setPageUrl(data.latestUrl || '');
        setSummaryCount(data.summaryCount || 0);
      }
    });
  };

  const handleSaveApiKey = () => {
    if (!apiKey.trim()) {
      setMessage('Please enter a valid API key');
      return;
    }

    chrome.runtime.sendMessage(
      { action: 'saveApiKey', apiKey: apiKey.trim() },
      (response) => {
        if (response && response.success) {
          setHasApiKey(true);
          setShowApiKeyInput(false);
          setMessage('API key saved successfully!');
          setTimeout(() => setMessage(''), 3000);
        }
      }
    );
  };

  const handleClearApiKey = () => {
    chrome.runtime.sendMessage(
      { action: 'saveApiKey', apiKey: '' },
      (response) => {
        if (response && response.success) {
          setHasApiKey(false);
          setApiKey('');
          setMessage('API key cleared');
          setTimeout(() => setMessage(''), 3000);
        }
      }
    );
  };

  return (
    <div className="popup-container">
      <div className="popup-header">
        <h1>WebSummarizer</h1>
        <div className="summary-count">
          Summaries: <span>{summaryCount}</span>
        </div>
      </div>

      {message && <div className="message">{message}</div>}

      {!hasApiKey && !showApiKeyInput && (
        <div className="api-key-prompt">
          <p>Configure your OpenAI API key to start summarizing webpages</p>
          <button onClick={() => setShowApiKeyInput(true)} className="btn-primary">
            Set API Key
          </button>
        </div>
      )}

      {showApiKeyInput && (
        <div className="api-key-section">
          <label htmlFor="api-key-input">OpenAI API Key:</label>
          <input
            id="api-key-input"
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="sk-..."
            className="api-key-input"
          />
          <div className="button-group">
            <button onClick={handleSaveApiKey} className="btn-primary">
              Save
            </button>
            <button onClick={() => setShowApiKeyInput(false)} className="btn-secondary">
              Cancel
            </button>
          </div>
        </div>
      )}

      {hasApiKey && !showApiKeyInput && (
        <div className="api-key-status">
          <div className="status-row">
            <span className="status-indicator">✓ API Key configured</span>
            <button onClick={() => setShowApiKeyInput(true)} className="btn-link">
              Update
            </button>
          </div>
        </div>
      )}

      {!loading && summary && (
        <div className="content-section">
          <div className="page-info">
            <h3>{pageTitle}</h3>
            <a href={pageUrl} target="_blank" rel="noopener noreferrer" className="page-url">
              {pageUrl}
            </a>
          </div>

          <div className="summary-section">
            <h2>Summary</h2>
            <p className="summary-text">{summary}</p>
          </div>

          {highlights && highlights.length > 0 && (
            <div className="highlights-section">
              <h2>Highlights</h2>
              <ul className="highlights-list">
                {highlights.map((highlight, index) => (
                  <li key={index}>{highlight}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {!loading && !summary && hasApiKey && (
        <div className="empty-state">
          <p>Click the "Summarize" button on any webpage to generate a summary</p>
        </div>
      )}

      <div className="popup-footer">
        <p className="footer-text">Powered by GPT-4o-mini</p>
      </div>
    </div>
  );
};

export default Popup;
