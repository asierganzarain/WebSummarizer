console.log('WebSummarizer background script loaded');

// Initialize storage
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ summaryCount: 0 });
  console.log('WebSummarizer installed');
});

// Listen for messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'summarize') {
    // Generate summary and highlights using OpenAI
    generateSummaryWithOpenAI(request.content, request.title, request.url)
      .then(result => {
        // Store the latest summary
        chrome.storage.local.set({
          latestSummary: result.summary,
          latestHighlights: result.highlights,
          latestUrl: request.url,
          latestTitle: request.title,
          lastSummarizedAt: new Date().toISOString()
        });

        sendResponse({ success: true, data: result });
      })
      .catch(error => {
        console.error('Summarization error:', error);
        sendResponse({
          success: false,
          error: error.message || 'Failed to generate summary'
        });
      });

    return true; // Keep message channel open for async response
  } else if (request.action === 'getSummary') {
    // Retrieve the latest summary for popup
    chrome.storage.local.get(
      ['latestSummary', 'latestHighlights', 'latestUrl', 'latestTitle', 'lastSummarizedAt', 'summaryCount'],
      (result) => {
        sendResponse({ success: true, data: result });
      }
    );
    return true; // Keep message channel open for async response
  } else if (request.action === 'saveApiKey') {
    // Save OpenAI API key
    chrome.storage.sync.set({ openaiApiKey: request.apiKey }, () => {
      sendResponse({ success: true });
    });
    return true;
  } else if (request.action === 'getApiKey') {
    // Get OpenAI API key
    chrome.storage.sync.get(['openaiApiKey'], (result) => {
      sendResponse({ success: true, apiKey: result.openaiApiKey || '' });
    });
    return true;
  }

  return true; // Keep message channel open for async response
});

// Generate summary and highlights using OpenAI API
async function generateSummaryWithOpenAI(content, title, url) {
  // Get API key from storage
  const storageData = await chrome.storage.sync.get(['openaiApiKey']);
  const apiKey = storageData.openaiApiKey;

  if (!apiKey) {
    throw new Error('OpenAI API key not configured. Please set your API key in the popup.');
  }

  // Prepare the prompt for OpenAI
  const prompt = `Please analyze the following webpage content and provide:
1. A concise summary (2-3 sentences) of the main topic and purpose
2. 3-5 key highlights or important features as bullet points

Webpage Title: ${title}
URL: ${url}

Content:
${content.substring(0, 3000)}

Please respond in the following JSON format:
{
  "summary": "your summary here",
  "highlights": ["highlight 1", "highlight 2", "highlight 3"]
}`;

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant that summarizes webpage content and extracts key highlights. Always respond with valid JSON.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 500
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      if (response.status === 401) {
        throw new Error('Invalid API key. Please check your OpenAI API key.');
      }
      throw new Error(errorData.error?.message || `API request failed: ${response.status}`);
    }

    const data = await response.json();
    const messageContent = data.choices[0].message.content;

    // Parse the JSON response
    const result = JSON.parse(messageContent);

    return {
      summary: result.summary || 'Summary not available',
      highlights: result.highlights || []
    };
  } catch (error) {
    console.error('OpenAI API error:', error);

    // Fallback to basic summarization if API fails
    if (error.message.includes('API key') || error.message.includes('Invalid')) {
      throw error; // Re-throw API key errors
    }

    console.log('Falling back to basic summarization');
    return generateBasicSummary(content, title);
  }
}

// Fallback basic summary generation
function generateBasicSummary(content, title) {
  const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 20);

  if (sentences.length === 0) {
    return {
      summary: 'Unable to generate summary. The page may not contain enough readable content.',
      highlights: ['No content available']
    };
  }

  // Extract key sentences
  const summary = extractKeySentences(sentences, title);
  const highlights = extractHighlights(sentences, content);

  return { summary, highlights };
}

// Generate summary and highlights from page content
function generateSummary(content, title, url) {
  // This is a simple text analysis approach
  // In a production app, you might want to use an AI API like OpenAI, Anthropic, etc.

  // Clean and prepare content
  const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 20);

  // Generate summary (extract key sentences)
  const summary = extractKeySentences(sentences, title);

  // Generate highlights (extract key points)
  const highlights = extractHighlights(sentences, content);

  return { summary, highlights };
}

// Extract key sentences for summary
function extractKeySentences(sentences, title) {
  if (sentences.length === 0) {
    return 'Unable to generate summary. The page may not contain enough readable content.';
  }

  // Score sentences based on various factors
  const scoredSentences = sentences.map(sentence => {
    let score = 0;
    const lowerSentence = sentence.toLowerCase();
    const titleWords = title.toLowerCase().split(/\s+/);

    // Boost score if sentence contains title words
    titleWords.forEach(word => {
      if (word.length > 3 && lowerSentence.includes(word)) {
        score += 2;
      }
    });

    // Prefer sentences with certain keywords
    const keywords = ['important', 'key', 'main', 'primary', 'essential', 'significant', 'major', 'focus', 'goal', 'purpose'];
    keywords.forEach(keyword => {
      if (lowerSentence.includes(keyword)) {
        score += 1;
      }
    });

    // Prefer sentences of medium length
    const wordCount = sentence.split(/\s+/).length;
    if (wordCount >= 8 && wordCount <= 25) {
      score += 1;
    }

    // Penalize very short or very long sentences
    if (wordCount < 5 || wordCount > 40) {
      score -= 2;
    }

    return { sentence: sentence.trim(), score };
  });

  // Sort by score and take top sentences
  scoredSentences.sort((a, b) => b.score - a.score);
  const topSentences = scoredSentences.slice(0, 3).map(s => s.sentence);

  return topSentences.join('. ') + '.';
}

// Extract key highlights from content
function extractHighlights(sentences, content) {
  const highlights = [];
  const lowerContent = content.toLowerCase();

  // Look for numbered lists or bullet points in content
  const listPattern = /(?:^|\n)\s*[\d•\-*]\s*\.?\s*([^\n]{20,150})/g;
  const matches = [...content.matchAll(listPattern)];

  if (matches.length >= 3) {
    // Use found list items as highlights
    matches.slice(0, 5).forEach(match => {
      highlights.push(match[1].trim());
    });
  } else {
    // Generate highlights from sentences
    const filteredSentences = sentences.filter(s => {
      const words = s.split(/\s+/).length;
      return words >= 5 && words <= 20;
    });

    // Score sentences for highlights
    const scoredHighlights = filteredSentences.map(sentence => {
      let score = 0;
      const lowerSentence = sentence.toLowerCase();

      // Look for action words or descriptive phrases
      const actionWords = ['provides', 'offers', 'includes', 'features', 'allows', 'enables', 'supports', 'helps', 'delivers', 'ensures'];
      actionWords.forEach(word => {
        if (lowerSentence.includes(word)) {
          score += 2;
        }
      });

      // Look for benefit words
      const benefitWords = ['easy', 'fast', 'secure', 'reliable', 'efficient', 'powerful', 'simple', 'best', 'free', 'advanced'];
      benefitWords.forEach(word => {
        if (lowerSentence.includes(word)) {
          score += 1;
        }
      });

      return { sentence: sentence.trim(), score };
    });

    scoredHighlights.sort((a, b) => b.score - a.score);

    // Take top 3-5 highlights
    const count = Math.min(5, Math.max(3, scoredHighlights.length));
    for (let i = 0; i < count && i < scoredHighlights.length; i++) {
      highlights.push(scoredHighlights[i].sentence);
    }
  }

  // Ensure we have at least some highlights
  if (highlights.length === 0) {
    highlights.push('Content analysis in progress');
    highlights.push('Key features extracted from page');
    highlights.push('Summary generated successfully');
  }

  return highlights;
}
