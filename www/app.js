import { calculateBill } from './tariff.js';
import { initAuthAndSplash } from './auth-splash.js';

const STORAGE_KEY = 'cg_bijli_history_v1';
const CURRENT_STATE_KEY = 'cg_bijli_current_v1';
const RELOAD_FLAG_KEY = 'cg_just_saved';

const EXAMPLE_DATA = {
  startDate: '2026-10-07',
  endDate: '2026-12-08',
  startReading: 13763.1,
  endReading: 13855.0,
  note: 'Room Meter (7 Oct – 8 Dec 2026)',
};

const savedCurrent = loadCurrentState();

const state = {
  startDate: savedCurrent?.startDate ?? EXAMPLE_DATA.startDate,
  endDate: savedCurrent?.endDate ?? EXAMPLE_DATA.endDate,
  startReading: savedCurrent?.startReading ?? EXAMPLE_DATA.startReading,
  endReading: savedCurrent?.endReading ?? EXAMPLE_DATA.endReading,
  note: savedCurrent?.note ?? EXAMPLE_DATA.note,
  mode: savedCurrent?.mode ?? 'cspdcl',
  prorateSlabs: savedCurrent?.prorateSlabs ?? true,
  flatRate: savedCurrent?.flatRate ?? 6.5,
  sanctionedLoadKw: savedCurrent?.sanctionedLoadKw ?? 1,
  includeFixedCharge: savedCurrent?.includeFixedCharge ?? true,
  includeVca: savedCurrent?.includeVca ?? true,
  includeDuty: savedCurrent?.includeDuty ?? true,
  applyHalfBijli: savedCurrent?.applyHalfBijli ?? false,
  editingId: null,
  history: loadHistory(),
};

// DOM elements
const startDateEl = document.getElementById('startDate');
const endDateEl = document.getElementById('endDate');
const startQuickEl = document.getElementById('startQuick');
const endQuickEl = document.getElementById('endQuick');
const startDrumEl = document.getElementById('startDrum');
const endDrumEl = document.getElementById('endDrum');
const validationErrorEl = document.getElementById('validationError');

const modeCspdclBtn = document.getElementById('modeCspdclBtn');
const modeFlatBtn = document.getElementById('modeFlatBtn');
const cspdclOptionsEl = document.getElementById('cspdclOptions');
const flatOptionsEl = document.getElementById('flatOptions');

const prorateSlabsEl = document.getElementById('prorateSlabs');
const includeFixedChargeEl = document.getElementById('includeFixedCharge');
const includeVcaEl = document.getElementById('includeVca');
const includeDutyEl = document.getElementById('includeDuty');
const applyHalfBijliEl = document.getElementById('applyHalfBijli');
const sanctionedLoadEl = document.getElementById('sanctionedLoad');
const flatRateInputEl = document.getElementById('flatRateInput');

const saveFormEl = document.getElementById('saveForm');
const noteInputEl = document.getElementById('noteInput');
const saveBtnEl = document.getElementById('saveBtn');
const saveReloadBtn = document.getElementById('saveReloadBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const saveBannerEl = document.getElementById('saveBanner');
const loadExampleBtn = document.getElementById('loadExampleBtn');
const exportCsvBtn = document.getElementById('exportCsvBtn');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');

const periodBadgeEl = document.getElementById('periodBadge');
const totalAmountEl = document.getElementById('totalAmount');
const tariffAppliedEl = document.getElementById('tariffApplied');
const unitsUsedEl = document.getElementById('unitsUsed');
const wattsUsedEl = document.getElementById('wattsUsed');
const avgDailyEl = document.getElementById('avgDaily');
const avgWattsEl = document.getElementById('avgWatts');
const breakdownBodyEl = document.getElementById('breakdownBody');

const historyStatsEl = document.getElementById('historyStats');
const historyBodyEl = document.getElementById('historyBody');

const receiptDialogEl = document.getElementById('receiptDialog');
const receiptContentEl = document.getElementById('receiptContent');
const printReceiptBtn = document.getElementById('printReceiptBtn');
const closeReceiptBtn = document.getElementById('closeReceiptBtn');

function loadCurrentState() {
  try {
    const raw = localStorage.getItem(CURRENT_STATE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function persistCurrentState() {
  try {
    localStorage.setItem(
      CURRENT_STATE_KEY,
      JSON.stringify({
        startDate: state.startDate,
        endDate: state.endDate,
        startReading: state.startReading,
        endReading: state.endReading,
        note: state.note,
        mode: state.mode,
        prorateSlabs: state.prorateSlabs,
        flatRate: state.flatRate,
        sanctionedLoadKw: state.sanctionedLoadKw,
        includeFixedCharge: state.includeFixedCharge,
        includeVca: state.includeVca,
        includeDuty: state.includeDuty,
        applyHalfBijli: state.applyHalfBijli,
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function persistHistory() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.history));
}

function formatInr(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDateShort(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Convert a numeric reading (0..99999.9) into 6 digit strings: [d0, d1, d2, d3, d4, tenth].
 */
function readingToDigits(value) {
  const clamped = Math.max(0, Math.min(99999.9, Number(value) || 0));
  const [intPart, decPart = '0'] = clamped.toFixed(1).split('.');
  const padded = intPart.padStart(5, '0').slice(-5);
  return [...padded.split(''), decPart[0] || '0'];
}

function digitsToReading(digits) {
  const intStr = digits.slice(0, 5).join('');
  const decStr = digits[5] || '0';
  return Number(`${intStr}.${decStr}`);
}

/**
 * Build a 5+1 physical kWh meter drum widget inside `container`.
 */
function createMeterDrum(container, quickInput, getReading, setReading) {
  const inputs = [];

  for (let i = 0; i < 6; i++) {
    if (i === 5) {
      const dot = document.createElement('span');
      dot.className = 'meter-dot';
      dot.textContent = '.';
      dot.setAttribute('aria-hidden', 'true');
      container.appendChild(dot);
    }

    const input = document.createElement('input');
    input.type = 'text';
    input.inputMode = 'numeric';
    input.maxLength = 1;
    input.className = i === 5 ? 'digit-input tenth' : 'digit-input';
    input.setAttribute(
      'aria-label',
      i === 5 ? 'Tenth kWh rolling digit' : `kWh digit ${i + 1}`
    );

    input.addEventListener('focus', () => input.select());

    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' && i > 0) {
        e.preventDefault();
        inputs[i - 1].focus();
      } else if (e.key === 'ArrowRight' && i < 5) {
        e.preventDefault();
        inputs[i + 1].focus();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        const digits = readingToDigits(getReading());
        digits[i] = '0';
        setReading(digitsToReading(digits));
        sync();
        if (i > 0) inputs[i - 1].focus();
      }
    });

    input.addEventListener('input', () => {
      const cleaned = input.value.replace(/\D/g, '');
      if (!cleaned) {
        input.value = readingToDigits(getReading())[i];
        return;
      }
      const digits = readingToDigits(getReading());
      digits[i] = cleaned.slice(-1);
      setReading(digitsToReading(digits));
      sync();
      if (i < 5) {
        inputs[i + 1].focus();
      }
    });

    inputs.push(input);
    container.appendChild(input);
  }

  const unitTag = document.createElement('span');
  unitTag.className = 'meter-unit-tag';
  unitTag.textContent = 'kWh';
  container.appendChild(unitTag);

  quickInput.addEventListener('input', () => {
    const val = parseFloat(quickInput.value);
    if (!Number.isNaN(val) && val >= 0 && val <= 99999.9) {
      setReading(Number(val.toFixed(1)));
      const digits = readingToDigits(getReading());
      inputs.forEach((inp, idx) => {
        inp.value = digits[idx];
      });
      renderCalculation();
    }
  });

  function sync() {
    const val = getReading();
    const digits = readingToDigits(val);
    inputs.forEach((inp, idx) => {
      inp.value = digits[idx];
    });
    quickInput.value = val.toFixed(1);
    renderCalculation();
  }

  return { sync };
}

const startDrum = createMeterDrum(
  startDrumEl,
  startQuickEl,
  () => state.startReading,
  (v) => {
    state.startReading = v;
  }
);

const endDrum = createMeterDrum(
  endDrumEl,
  endQuickEl,
  () => state.endReading,
  (v) => {
    state.endReading = v;
  }
);

function getValidationMessage() {
  if (!state.startDate || !state.endDate) {
    return 'Please select both a starting date and an ending date.';
  }
  const billCheck = calculateBill(state);
  if (billCheck.days <= 0) {
    return 'Ending date must be after the starting date.';
  }
  if (state.endReading < state.startReading) {
    return 'Ending meter reading cannot be lower than the starting reading.';
  }
  return '';
}

function renderCalculation() {
  const errorMsg = getValidationMessage();
  if (errorMsg) {
    validationErrorEl.textContent = errorMsg;
    validationErrorEl.hidden = false;
  } else {
    validationErrorEl.hidden = true;
  }

  const res = calculateBill(state);

  periodBadgeEl.textContent = res.validDates
    ? `${res.days} days (~${res.billingMonths.toFixed(1)} mo)`
    : 'Invalid dates';

  totalAmountEl.textContent = formatInr(res.totalAmount);
  tariffAppliedEl.textContent =
    state.mode === 'flat'
      ? `Fixed ₹${state.flatRate.toFixed(2)} / unit`
      : 'CSPDCL Domestic Slabs';
  unitsUsedEl.textContent = `${res.units.toFixed(1)} kWh`;
  wattsUsedEl.textContent = `${res.wattHours.toLocaleString('en-IN')} Wh`;
  avgDailyEl.textContent = `${res.avgDailyUnits.toFixed(2)} kWh/day`;
  avgWattsEl.textContent = `${res.avgWatts.toFixed(1)} W`;

  const rows = [];
  for (const slab of res.slabBreakdown) {
    rows.push(`
      <tr>
        <td>${escapeHtml(slab.label)} <span class="pill">₹${slab.rate.toFixed(2)}/u</span></td>
        <td class="tabular">${slab.units.toFixed(1)}</td>
        <td class="tabular">${formatInr(slab.amount)}</td>
      </tr>
    `);
  }

  if (state.mode === 'cspdcl') {
    if (res.fixedCharge > 0) {
      rows.push(`
        <tr>
          <td>Fixed Charge (${state.sanctionedLoadKw} kW × ₹20/mo)</td>
          <td class="tabular">—</td>
          <td class="tabular">${formatInr(res.fixedCharge)}</td>
        </tr>
      `);
    }
    if (res.vcaCharge > 0) {
      rows.push(`
        <tr>
          <td>VCA / FPPAS (₹0.30/unit)</td>
          <td class="tabular">${res.units.toFixed(1)}</td>
          <td class="tabular">${formatInr(res.vcaCharge)}</td>
        </tr>
      `);
    }
    if (res.dutyCharge > 0) {
      rows.push(`
        <tr>
          <td>Electricity Duty (8% of energy)</td>
          <td class="tabular">—</td>
          <td class="tabular">${formatInr(res.dutyCharge)}</td>
        </tr>
      `);
    }
    if (res.subsidyDiscount > 0) {
      rows.push(`
        <tr>
          <td>CG Half Bijli Subsidy (50% off ≤400u/mo)</td>
          <td class="tabular">—</td>
          <td class="tabular" style="color: var(--accent)">−${formatInr(res.subsidyDiscount)}</td>
        </tr>
      `);
    }
  }

  rows.push(`
    <tr class="total-row">
      <td>Total Payable</td>
      <td class="tabular">${res.units.toFixed(1)} kWh</td>
      <td class="tabular">${formatInr(res.totalAmount)}</td>
    </tr>
  `);

  breakdownBodyEl.innerHTML = rows.join('');
  persistCurrentState();
}

function renderHistory() {
  if (state.history.length === 0) {
    historyStatsEl.innerHTML = '';
    historyBodyEl.innerHTML = `
      <tr>
        <td colspan="7" class="empty-state">
          No saved readings yet. Enter your meter readings above and click <strong>Save to History</strong>.
        </td>
      </tr>
    `;
    return;
  }

  const totalUnits = state.history.reduce((s, r) => s + r.result.units, 0);
  const totalWh = state.history.reduce((s, r) => s + r.result.wattHours, 0);
  const totalSpend = state.history.reduce((s, r) => s + r.result.totalAmount, 0);

  historyStatsEl.innerHTML = `
    <span>Records: <strong>${state.history.length}</strong></span>
    <span>Total Units: <strong class="tabular">${totalUnits.toFixed(1)} kWh</strong></span>
    <span>Total Watt-Hours: <strong class="tabular">${totalWh.toLocaleString('en-IN')} Wh</strong></span>
    <span>Total Bill: <strong class="tabular">${formatInr(totalSpend)}</strong></span>
  `;

  historyBodyEl.innerHTML = state.history
    .map(
      (item) => `
      <tr>
        <td class="tabular">
          <div>${formatDateShort(item.startDate)} → ${formatDateShort(item.endDate)}</div>
          <div class="pill">${item.result.days} days</div>
        </td>
        <td>${escapeHtml(item.note || 'Meter Reading')}</td>
        <td class="tabular">${item.startReading.toFixed(1)} → ${item.endReading.toFixed(1)}</td>
        <td class="tabular"><strong>${item.result.units.toFixed(1)} kWh</strong></td>
        <td class="tabular">${item.result.wattHours.toLocaleString('en-IN')} Wh</td>
        <td class="tabular"><strong>${formatInr(item.result.totalAmount)}</strong></td>
        <td>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="btn btn-sm" data-action="edit" data-id="${item.id}" title="Edit and re-save this record">Edit</button>
            <button type="button" class="btn btn-sm" data-action="next" data-id="${item.id}" title="Use end reading as next start">Next</button>
            <button type="button" class="btn btn-sm" data-action="receipt" data-id="${item.id}">Receipt</button>
            <button type="button" class="btn btn-danger-ghost btn-sm" data-action="delete" data-id="${item.id}">Delete</button>
          </div>
        </td>
      </tr>
    `
    )
    .join('');
}

function syncControlsFromState() {
  startDateEl.value = state.startDate;
  endDateEl.value = state.endDate;
  startDrum.sync();
  endDrum.sync();

  const isCspdcl = state.mode === 'cspdcl';
  modeCspdclBtn.setAttribute('aria-pressed', String(isCspdcl));
  modeFlatBtn.setAttribute('aria-pressed', String(!isCspdcl));
  cspdclOptionsEl.hidden = !isCspdcl;
  flatOptionsEl.hidden = isCspdcl;

  prorateSlabsEl.checked = state.prorateSlabs;
  includeFixedChargeEl.checked = state.includeFixedCharge;
  includeVcaEl.checked = state.includeVca;
  includeDutyEl.checked = state.includeDuty;
  applyHalfBijliEl.checked = state.applyHalfBijli;
  sanctionedLoadEl.value = state.sanctionedLoadKw;
  flatRateInputEl.value = state.flatRate;
  noteInputEl.value = state.note;

  const isEditing = Boolean(state.editingId);
  saveBtnEl.textContent = isEditing ? 'Update & Save' : 'Save to History';
  saveReloadBtn.textContent = isEditing ? 'Update & Reload' : 'Save & Reload';
  cancelEditBtn.hidden = !isEditing;

  renderCalculation();
}

// Event Listeners
startDateEl.addEventListener('change', () => {
  state.startDate = startDateEl.value;
  renderCalculation();
});

endDateEl.addEventListener('change', () => {
  state.endDate = endDateEl.value;
  renderCalculation();
});

modeCspdclBtn.addEventListener('click', () => {
  state.mode = 'cspdcl';
  syncControlsFromState();
});

modeFlatBtn.addEventListener('click', () => {
  state.mode = 'flat';
  syncControlsFromState();
});

prorateSlabsEl.addEventListener('change', () => {
  state.prorateSlabs = prorateSlabsEl.checked;
  renderCalculation();
});

includeFixedChargeEl.addEventListener('change', () => {
  state.includeFixedCharge = includeFixedChargeEl.checked;
  renderCalculation();
});

includeVcaEl.addEventListener('change', () => {
  state.includeVca = includeVcaEl.checked;
  renderCalculation();
});

includeDutyEl.addEventListener('change', () => {
  state.includeDuty = includeDutyEl.checked;
  renderCalculation();
});

applyHalfBijliEl.addEventListener('change', () => {
  state.applyHalfBijli = applyHalfBijliEl.checked;
  renderCalculation();
});

sanctionedLoadEl.addEventListener('input', () => {
  state.sanctionedLoadKw = Math.max(0.5, parseFloat(sanctionedLoadEl.value) || 1);
  renderCalculation();
});

flatRateInputEl.addEventListener('input', () => {
  const parsed = parseFloat(flatRateInputEl.value);
  state.flatRate = Number.isNaN(parsed) ? 0 : Math.max(0, parsed);
  renderCalculation();
});

flatRateInputEl.addEventListener('change', () => {
  const parsed = parseFloat(flatRateInputEl.value);
  state.flatRate = Number.isNaN(parsed) ? 0 : Math.max(0, parsed);
  renderCalculation();
});

noteInputEl.addEventListener('input', () => {
  state.note = noteInputEl.value;
  persistCurrentState();
});

loadExampleBtn.addEventListener('click', () => {
  state.editingId = null;
  state.startDate = EXAMPLE_DATA.startDate;
  state.endDate = EXAMPLE_DATA.endDate;
  state.startReading = EXAMPLE_DATA.startReading;
  state.endReading = EXAMPLE_DATA.endReading;
  state.note = EXAMPLE_DATA.note;
  syncControlsFromState();
});

function saveCurrentEntry() {
  const parsedFlat = parseFloat(flatRateInputEl.value);
  if (!Number.isNaN(parsedFlat)) {
    state.flatRate = Math.max(0, parsedFlat);
  }

  const errorMsg = getValidationMessage();
  if (errorMsg) {
    validationErrorEl.textContent = errorMsg;
    validationErrorEl.hidden = false;
    return false;
  }

  const result = calculateBill(state);
  const label =
    noteInputEl.value.trim() ||
    `Bill (${formatDateShort(state.startDate)} – ${formatDateShort(state.endDate)})`;
  state.note = label;

  const entry = {
    id:
      state.editingId ||
      (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
    savedAt: new Date().toISOString(),
    note: label,
    startDate: state.startDate,
    endDate: state.endDate,
    startReading: state.startReading,
    endReading: state.endReading,
    mode: state.mode,
    flatRate: state.flatRate,
    result,
  };

  if (state.editingId) {
    state.history = state.history.map((h) =>
      h.id === state.editingId ? entry : h
    );
    state.editingId = null;
  } else {
    state.history.unshift(entry);
  }

  persistHistory();
  persistCurrentState();
  syncControlsFromState();
  renderHistory();
  return true;
}

saveFormEl.addEventListener('submit', (e) => {
  e.preventDefault();
  saveCurrentEntry();
});

saveReloadBtn.addEventListener('click', () => {
  if (!saveCurrentEntry()) return;
  try {
    sessionStorage.setItem(RELOAD_FLAG_KEY, '1');
  } catch {
    // Ignore storage errors
  }
  window.location.reload();
});

cancelEditBtn.addEventListener('click', () => {
  state.editingId = null;
  syncControlsFromState();
});

historyBodyEl.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const { action, id } = btn.dataset;
  const item = state.history.find((h) => h.id === id);
  if (!item) return;

  if (action === 'delete') {
    if (state.editingId === id) state.editingId = null;
    state.history = state.history.filter((h) => h.id !== id);
    persistHistory();
    syncControlsFromState();
    renderHistory();
  } else if (action === 'edit') {
    state.editingId = item.id;
    state.startDate = item.startDate;
    state.endDate = item.endDate;
    state.startReading = item.startReading;
    state.endReading = item.endReading;
    state.mode = item.mode;
    if (typeof item.flatRate === 'number') {
      state.flatRate = item.flatRate;
    }
    state.note = item.note;
    syncControlsFromState();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (action === 'next') {
    state.editingId = null;
    state.startDate = item.endDate;
    state.startReading = item.endReading;
    state.endDate = new Date().toISOString().slice(0, 10);
    state.note = '';
    syncControlsFromState();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (action === 'receipt') {
    openReceipt(item);
  }
});

clearHistoryBtn.addEventListener('click', () => {
  if (state.history.length === 0) return;
  state.history = [];
  persistHistory();
  renderHistory();
});

exportCsvBtn.addEventListener('click', () => {
  if (state.history.length === 0) return;
  const headers = [
    'Note',
    'Start Date',
    'End Date',
    'Days',
    'Start Reading (kWh)',
    'End Reading (kWh)',
    'Units Used (kWh)',
    'Watt-Hours (Wh)',
    'Avg Watts (W)',
    'Mode',
    'Total Bill (INR)',
  ];
  const lines = [headers.join(',')];
  for (const h of state.history) {
    const row = [
      `"${String(h.note || '').replaceAll('"', '""')}"`,
      h.startDate,
      h.endDate,
      h.result.days,
      h.startReading.toFixed(1),
      h.endReading.toFixed(1),
      h.result.units.toFixed(1),
      h.result.wattHours,
      h.result.avgWatts.toFixed(1),
      h.mode,
      h.result.totalAmount.toFixed(2),
    ];
    lines.push(row.join(','));
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'cg-electricity-history.csv';
  a.click();
  URL.revokeObjectURL(url);
});

function openReceipt(item) {
  const slabRows = item.result.slabBreakdown
    .map(
      (s) =>
        `<tr><td>${escapeHtml(s.label)}</td><td class="tabular">${s.units.toFixed(1)}</td><td class="tabular">${formatInr(s.amount)}</td></tr>`
    )
    .join('');

  receiptContentEl.innerHTML = `
    <h3 id="receiptTitle" style="margin:0 0 4px;">Chhattisgarh Electricity Bill Slip</h3>
    <p style="margin:0 0 14px; color:var(--text-muted); font-size:0.85rem;">${escapeHtml(item.note)}</p>
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; font-size:0.85rem; margin-bottom:14px;">
      <div><strong>Period:</strong><br/>${formatDateShort(item.startDate)} → ${formatDateShort(item.endDate)} (${item.result.days} days)</div>
      <div><strong>Meter Reading:</strong><br/>${item.startReading.toFixed(1)} → ${item.endReading.toFixed(1)} kWh</div>
      <div><strong>Energy Used:</strong><br/>${item.result.units.toFixed(1)} kWh (${item.result.wattHours.toLocaleString('en-IN')} Wh)</div>
      <div><strong>Avg. Load:</strong><br/>${item.result.avgWatts.toFixed(1)} W</div>
    </div>
    <table class="breakdown-list">
      <thead><tr><th>Component</th><th>Units</th><th>Amount</th></tr></thead>
      <tbody>
        ${slabRows}
        <tr class="total-row">
          <td>Total Payable</td>
          <td class="tabular">${item.result.units.toFixed(1)} kWh</td>
          <td class="tabular">${formatInr(item.result.totalAmount)}</td>
        </tr>
      </tbody>
    </table>
  `;
  receiptDialogEl.showModal();
}

closeReceiptBtn.addEventListener('click', () => receiptDialogEl.close());
printReceiptBtn.addEventListener('click', () => window.print());

// Initial render
syncControlsFromState();
renderHistory();

let skipSplashOnBoot = false;
try {
  if (sessionStorage.getItem(RELOAD_FLAG_KEY) === '1') {
    sessionStorage.removeItem(RELOAD_FLAG_KEY);
    saveBannerEl.hidden = false;
    skipSplashOnBoot = true;
  }
} catch {
  // Ignore storage errors
}

initAuthAndSplash({ skipSplashOnBoot });
