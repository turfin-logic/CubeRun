(function () {
  const STORAGE_KEY = 'crLegalRegion';

  const COUNTRIES = [
    { code: 'GLOBAL', name: 'Worldwide / Global View (All Regions)', group: 'global' },
    { code: 'IN', name: 'India', group: 'in' },
    { code: 'US-CA', name: 'United States — California', group: 'us' },
    { code: 'US', name: 'United States — Other States', group: 'us' },
    { code: 'GB', name: 'United Kingdom', group: 'uk' },
    { code: 'CH', name: 'Switzerland', group: 'eea' },
    { code: 'DE', name: 'Germany (EU/EEA)', group: 'eea' },
    { code: 'FR', name: 'France (EU/EEA)', group: 'eea' },
    { code: 'ES', name: 'Spain (EU/EEA)', group: 'eea' },
    { code: 'IT', name: 'Italy (EU/EEA)', group: 'eea' },
    { code: 'NL', name: 'Netherlands (EU/EEA)', group: 'eea' },
    { code: 'PL', name: 'Poland (EU/EEA)', group: 'eea' },
    { code: 'SE', name: 'Sweden (EU/EEA)', group: 'eea' },
    { code: 'BE', name: 'Belgium (EU/EEA)', group: 'eea' },
    { code: 'AT', name: 'Austria (EU/EEA)', group: 'eea' },
    { code: 'IE', name: 'Ireland (EU/EEA)', group: 'eea' },
    { code: 'PT', name: 'Portugal (EU/EEA)', group: 'eea' },
    { code: 'DK', name: 'Denmark (EU/EEA)', group: 'eea' },
    { code: 'FI', name: 'Finland (EU/EEA)', group: 'eea' },
    { code: 'NO', name: 'Norway (EEA)', group: 'eea' },
    { code: 'BR', name: 'Brazil', group: 'br' },
    { code: 'CA', name: 'Canada (incl. Quebec)', group: 'ca' },
    { code: 'AU', name: 'Australia', group: 'au' },
    { code: 'NZ', name: 'New Zealand', group: 'nz' },
    { code: 'JP', name: 'Japan', group: 'jp' },
    { code: 'KR', name: 'South Korea', group: 'kr' },
    { code: 'SG', name: 'Singapore', group: 'apac' },
    { code: 'TH', name: 'Thailand', group: 'apac' },
    { code: 'ID', name: 'Indonesia', group: 'id' },
    { code: 'ZA', name: 'South Africa', group: 'za' }
  ];

  const EEA_CODES = new Set([
    'AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IS','IE',
    'IT','LV','LI','LT','LU','MT','NL','NO','PL','PT','RO','SK','SI','ES','SE'
  ]);

  const TZ_MAP = {
    'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN',
    'America/Los_Angeles': 'US-CA', 'America/New_York': 'US', 'America/Chicago': 'US',
    'America/Denver': 'US', 'America/Phoenix': 'US', 'America/Anchorage': 'US', 'Pacific/Honolulu': 'US',
    'America/Toronto': 'CA', 'America/Vancouver': 'CA', 'America/Montreal': 'CA', 'America/Edmonton': 'CA',
    'America/Sao_Paulo': 'BR', 'America/Fortaleza': 'BR', 'America/Manaus': 'BR', 'America/Recife': 'BR',
    'Europe/London': 'GB', 'Europe/Zurich': 'CH',
    'Europe/Berlin': 'DE', 'Europe/Paris': 'FR', 'Europe/Madrid': 'ES', 'Europe/Rome': 'IT',
    'Europe/Amsterdam': 'NL', 'Europe/Warsaw': 'PL', 'Europe/Stockholm': 'SE', 'Europe/Brussels': 'BE',
    'Europe/Vienna': 'AT', 'Europe/Dublin': 'IE', 'Europe/Lisbon': 'PT', 'Europe/Copenhagen': 'DK',
    'Europe/Helsinki': 'FI', 'Europe/Oslo': 'NO',
    'Australia/Sydney': 'AU', 'Australia/Melbourne': 'AU', 'Australia/Brisbane': 'AU', 'Australia/Perth': 'AU',
    'Pacific/Auckland': 'NZ',
    'Asia/Tokyo': 'JP', 'Asia/Seoul': 'KR', 'Asia/Singapore': 'SG',
    'Asia/Bangkok': 'TH', 'Asia/Jakarta': 'ID', 'Africa/Johannesburg': 'ZA'
  };

  function detectOnDeviceRegion() {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (TZ_MAP[tz]) return { code: TZ_MAP[tz], hint: tz };
      if (tz.startsWith('Europe/')) return { code: 'DE', hint: tz };
      if (tz.startsWith('Australia/')) return { code: 'AU', hint: tz };
      const langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]).filter(Boolean);
      for (const l of langs) {
        const parts = String(l).split(/[-_]/);
        if (parts.length >= 2) {
          const reg = parts[1].toUpperCase();
          if (COUNTRIES.some(c => c.code === reg)) return { code: reg, hint: l };
          if (EEA_CODES.has(reg)) return { code: 'DE', hint: l };
        }
      }
    } catch (e) {}
    return { code: 'GLOBAL', hint: '' };
  }

  function mapCountryCodeToGroup(code) {
    if (!code || code === 'GLOBAL') return 'global';
    if (code === 'US-CA' || code === 'US') return 'us';
    if (code === 'IN') return 'in';
    if (code === 'GB') return 'uk';
    if (code === 'CH' || EEA_CODES.has(code)) return 'eea';
    if (code === 'BR') return 'br';
    if (code === 'CA') return 'ca';
    if (code === 'AU') return 'au';
    if (code === 'NZ') return 'nz';
    if (code === 'JP') return 'jp';
    if (code === 'KR') return 'kr';
    if (code === 'ID') return 'id';
    if (code === 'SG' || code === 'TH') return 'apac';
    if (code === 'ZA') return 'za';
    return 'global';
  }

  function populateSelect(selectEl, filterText, currentCode) {
    const q = (filterText || '').trim().toLowerCase();
    const filtered = COUNTRIES.filter(c =>
      !q || c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
    );
    const list = filtered.length ? filtered : [COUNTRIES[0]];
    selectEl.innerHTML = '';
    list.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.code;
      opt.textContent = c.name;
      if (c.code === currentCode) opt.selected = true;
      selectEl.appendChild(opt);
    });
  }

  function applySelection(code, sourceLabel) {
    const group = mapCountryCodeToGroup(code);
    const statusEl = document.getElementById('region-status');
    const bannerEl = document.getElementById('region-highlight-banner');
    const cards = document.querySelectorAll('.region-card[data-region]');

    cards.forEach(card => {
      const regions = (card.getAttribute('data-region') || '').split(',');
      card.classList.toggle('is-active', group !== 'global' && regions.includes(group));
    });

    const entry = COUNTRIES.find(c => c.code === code) || { code, name: code };
    if (statusEl) {
      statusEl.textContent = sourceLabel + ': ' + entry.name;
    }

    if (bannerEl) {
      if (group === 'global') {
        bannerEl.hidden = true;
      } else {
        const activeCard = document.querySelector('.region-card.is-active');
        const heading = activeCard ? (activeCard.querySelector('h3')?.textContent || entry.name) : entry.name;
        const summary = activeCard ? (activeCard.getAttribute('data-summary') || '') : '';
        bannerEl.innerHTML = '<h4>Highlighted Region: ' + heading + '</h4>' +
          '<p style="margin:0;">' + summary + ' <a href="#' + (activeCard ? activeCard.id : 's12') + '">Jump to section &darr;</a></p>';
        bannerEl.hidden = false;
      }
    }
  }

  function init() {
    const searchEl = document.getElementById('region-search');
    const selectEl = document.getElementById('region-select');
    const resetEl = document.getElementById('region-reset');
    if (!selectEl) return;

    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (e) {}

    if (saved && saved.mode === 'manual' && saved.code) {
      populateSelect(selectEl, '', saved.code);
      applySelection(saved.code, 'Manual selection (saved across Privacy & Terms)');
    } else {
      const detected = detectOnDeviceRegion();
      populateSelect(selectEl, '', detected.code);
      const label = detected.code === 'GLOBAL'
        ? 'Worldwide / Global View'
        : 'Suggested region from browser timezone/locale (zero external IP tracking)';
      applySelection(detected.code, label);
    }

    if (searchEl) {
      searchEl.addEventListener('input', () => {
        populateSelect(selectEl, searchEl.value, selectEl.value);
      });
    }

    selectEl.addEventListener('change', () => {
      const val = selectEl.value || 'GLOBAL';
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ code: val, mode: 'manual' })); } catch (e) {}
      applySelection(val, 'Manual selection (saved across Privacy & Terms)');
    });

    if (resetEl) {
      resetEl.addEventListener('click', () => {
        try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
        if (searchEl) searchEl.value = '';
        populateSelect(selectEl, '', 'GLOBAL');
        applySelection('GLOBAL', 'Preference reset — Worldwide / Global View');
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
