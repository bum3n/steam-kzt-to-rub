(function () {
  'use strict';

  const rateInput = document.getElementById('rate');
  const enabledInput = document.getElementById('enabled');
  const decimalsInput = document.getElementById('decimals');
  const previewEl = document.getElementById('preview');
  const saveBtn = document.getElementById('save');
  const statusEl = document.getElementById('status');

  let statusTimer = null;

  function parseRate(raw) {
    const normalized = String(raw).trim().replace(',', '.');
    const num = parseFloat(normalized);
    return Number.isFinite(num) && num > 0 ? num : NaN;
  }

  function updatePreview() {
    const rate = parseRate(rateInput.value);
    if (Number.isNaN(rate)) {
      rateInput.classList.add('invalid');
      previewEl.textContent = '5 000 ₸ = —';
      return;
    }
    rateInput.classList.remove('invalid');
    const converted = KztRub.convertText('5\u00a0000\u20B8', rate, decimalsInput.checked);
    previewEl.textContent = '5 000 ₸ = ' + converted;
  }

  function showStatus(text, isError) {
    clearTimeout(statusTimer);
    statusEl.textContent = text;
    statusEl.className = isError ? 'error' : '';
    if (!isError) {
      statusTimer = setTimeout(function () {
        statusEl.textContent = '';
      }, 2000);
    }
  }

  chrome.storage.sync.get(KztRub.DEFAULTS, function (stored) {
    rateInput.value = stored.rate;
    enabledInput.checked = Boolean(stored.enabled);
    decimalsInput.checked = Boolean(stored.decimals);
    updatePreview();
  });

  rateInput.addEventListener('input', updatePreview);
  decimalsInput.addEventListener('change', updatePreview);

  saveBtn.addEventListener('click', function () {
    const rate = parseRate(rateInput.value);
    if (Number.isNaN(rate)) {
      rateInput.classList.add('invalid');
      showStatus('Введите курс > 0', true);
      return;
    }

    chrome.storage.sync.set(
      {
        rate: rate,
        enabled: enabledInput.checked,
        decimals: decimalsInput.checked
      },
      function () {
        showStatus('Сохранено', false);
      }
    );
  });
})();
