(function () {
  'use strict';

  const SKIP_TAGS = new Set([
    'SCRIPT',
    'STYLE',
    'NOSCRIPT',
    'TEXTAREA',
    'INPUT',
    'SELECT',
    'OPTION'
  ]);

  let settings = Object.assign({}, KztRub.DEFAULTS);
  const originals = new Map();

  function sanitizeRate(value) {
    const num = Number(value);
    return Number.isFinite(num) && num > 0 ? num : KztRub.DEFAULTS.rate;
  }

  function shouldSkip(node) {
    const parent = node.parentElement;
    if (!parent) return true;
    if (SKIP_TAGS.has(parent.tagName)) return true;
    if (parent.isContentEditable) return true;
    return false;
  }

  function processNode(textNode) {
    if (!settings.enabled) return;
    if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return;
    if (!KztRub.hasKzt(textNode.data)) return;
    if (shouldSkip(textNode)) return;

    const orig = textNode.data;
    const converted = KztRub.convertText(orig, settings.rate, settings.decimals);
    if (converted === orig) return;

    originals.set(textNode, orig);
    textNode.data = converted;

    const parent = textNode.parentElement;
    if (parent && !parent.title) {
      parent.title = orig.trim();
      parent.dataset.kztTitle = '1';
    }
  }

  function scan(root) {
    if (!settings.enabled || !root) return;
    if (root.nodeType === Node.TEXT_NODE) {
      processNode(root);
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) {
      return;
    }

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let current;
    while ((current = walker.nextNode())) {
      if (KztRub.hasKzt(current.data)) {
        nodes.push(current);
      }
    }
    for (let i = 0; i < nodes.length; i++) {
      processNode(nodes[i]);
    }
  }

  function clearTitles() {
    const titled = document.querySelectorAll('[data-kzt-title]');
    for (let i = 0; i < titled.length; i++) {
      titled[i].removeAttribute('title');
      delete titled[i].dataset.kztTitle;
    }
  }

  function reapply() {
    for (const [node, orig] of originals.entries()) {
      if (!node.isConnected) {
        originals.delete(node);
        continue;
      }
      if (settings.enabled) {
        node.data = KztRub.convertText(orig, settings.rate, settings.decimals);
        const parent = node.parentElement;
        if (parent && parent.dataset.kztTitle === '1') {
          parent.title = orig.trim();
        }
      } else {
        node.data = orig;
      }
    }

    if (!settings.enabled) {
      clearTitles();
      originals.clear();
    } else if (document.body) {
      scan(document.body);
    }
  }

  const observer = new MutationObserver(function (mutations) {
    if (!settings.enabled) return;
    for (let i = 0; i < mutations.length; i++) {
      const m = mutations[i];
      if (m.type === 'characterData') {
        processNode(m.target);
      } else if (m.type === 'childList') {
        for (let j = 0; j < m.addedNodes.length; j++) {
          scan(m.addedNodes[j]);
        }
      }
    }
  });

  chrome.storage.sync.get(KztRub.DEFAULTS, function (stored) {
    settings = {
      rate: sanitizeRate(stored.rate),
      enabled: Boolean(stored.enabled),
      decimals: Boolean(stored.decimals)
    };
    if (document.body) {
      scan(document.body);
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true
      });
    }
  });

  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area !== 'sync') return;
    if (changes.rate) settings.rate = sanitizeRate(changes.rate.newValue);
    if (changes.enabled) settings.enabled = Boolean(changes.enabled.newValue);
    if (changes.decimals) settings.decimals = Boolean(changes.decimals.newValue);
    reapply();
  });
})();
