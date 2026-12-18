(function (root) {
  'use strict';

  const DEFAULTS = {
    rate: 0.18,
    enabled: true,
    decimals: false
  };

  const KZT_CHAR = '\u20B8';
  const RUB_CHAR = '\u20BD';
  const NBSP = '\u00a0';
  const KZT_PATTERN = '(\\d{1,3}(?:[ \\u00a0\\u202f]\\d{3})+|\\d+)(?:[.,](\\d{1,2}))?[ \\u00a0\\u202f]*\\u20B8';

  function hasKzt(text) {
    return typeof text === 'string' && text.includes(KZT_CHAR);
  }

  function parseAmount(intPart, fracPart) {
    const cleanInt = intPart.replace(/[ \u00a0\u202f]/g, '');
    return parseFloat(cleanInt + '.' + (fracPart || '0'));
  }

  function formatRub(value, decimals) {
    const normalized = decimals ? value : Math.round(value);
    const opts = decimals
      ? { minimumFractionDigits: 2, maximumFractionDigits: 2 }
      : { maximumFractionDigits: 0 };
    return normalized.toLocaleString('ru-RU', opts) + NBSP + RUB_CHAR;
  }

  function convertText(text, rate, decimals) {
    if (!hasKzt(text)) return text;
    const regex = new RegExp(KZT_PATTERN, 'g');
    return text.replace(regex, function (_match, intPart, fracPart) {
      const amount = parseAmount(intPart, fracPart);
      return formatRub(amount * rate, Boolean(decimals));
    });
  }

  const api = {
    DEFAULTS: DEFAULTS,
    hasKzt: hasKzt,
    convertText: convertText,
    formatRub: formatRub
  };

  root.KztRub = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
