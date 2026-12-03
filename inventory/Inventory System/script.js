/* ===== TOAST NOTIFICATIONS ===== */
const toastContainer = document.getElementById('toastContainer');

function showToast(message, type){
  const toast = document.createElement('div');
  toast.className = `toast${type ? ` toast-${type}` : ''}`;
  toast.textContent = message;
  toastContainer.appendChild(toast);

  void toast.offsetWidth;
  toast.classList.add('show');

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 220);
  }, 2600);
}

/* ===== CUSTOM CONFIRM / ALERT POPUP ===== */
const confirmOverlay = document.getElementById('confirmOverlay');
const confirmTitle = document.getElementById('confirmTitle');
const confirmMessage = document.getElementById('confirmMessage');
const confirmOk = document.getElementById('confirmOk');
const confirmCancel = document.getElementById('confirmCancel');

function showConfirm(message, options){
  const opts = options || {};
  const alertOnly = Boolean(opts.alertOnly);

  confirmTitle.textContent = opts.title || (alertOnly ? 'Notice' : 'Please Confirm');
  confirmMessage.textContent = message;
  confirmCancel.style.display = alertOnly ? 'none' : '';
  confirmOk.textContent = opts.okText || (alertOnly ? 'OK' : 'Yes');
  confirmOverlay.classList.add('show');

  return new Promise(resolve => {
    function cleanup(result){
      confirmOverlay.classList.remove('show');
      confirmOk.removeEventListener('click', onOk);
      confirmCancel.removeEventListener('click', onCancel);
      confirmOverlay.removeEventListener('click', onBackdrop);
      document.removeEventListener('keydown', onKeyDown);
      resolve(result);
    }
    function onOk(){ cleanup(true); }
    function onCancel(){ cleanup(false); }
    function onBackdrop(e){
      if (e.target === confirmOverlay) cleanup(alertOnly);
    }
    function onKeyDown(e){
      if (e.key === 'Escape') cleanup(alertOnly);
    }

    confirmOk.addEventListener('click', onOk);
    confirmCancel.addEventListener('click', onCancel);
    confirmOverlay.addEventListener('click', onBackdrop);
    document.addEventListener('keydown', onKeyDown);
    confirmOk.focus();
  });
}

function showAlert(message, title){
  return showConfirm(message, { alertOnly: true, title: title || 'Notice' });
}

/* ===== LIGHTBOX (for Info photos) ===== */
const lightboxOverlay = document.getElementById('lightboxOverlay');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxCaption = document.getElementById('lightboxCaption');
const lightboxClose = document.getElementById('lightboxClose');

function openLightbox(src, caption){
  if (!src) return;
  lightboxImg.src = src;
  lightboxCaption.textContent = caption || '';
  lightboxOverlay.classList.add('show');
}

function closeLightbox(){
  lightboxOverlay.classList.remove('show');
}

lightboxClose.addEventListener('click', closeLightbox);
lightboxOverlay.addEventListener('click', (e) => {
  if (e.target === lightboxOverlay) closeLightbox();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && lightboxOverlay.classList.contains('show')){
    closeLightbox();
  }
});

/* ===== STORAGE, DATE & ESCAPING HELPERS ===== */
const INVENTORY_KEY = 'tabuko-inventory';
const RECORDS_KEY = 'tabuko-by-date-records';
const INFO_KEY = 'tabuko-info-rows';

function readStorageJSON(key, fallback){
  try{
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed !== null && typeof parsed === 'object' ? parsed : fallback;
  } catch (err){
    return fallback;
  }
}

function writeStorageJSON(key, value){
  try{
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err){
    showAlert('Browser storage is full or unavailable. Try exporting a JSON backup or removing large photos.');
    return false;
  }
}

function escapeHTML(str){
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getLocalDateString(dateObj){
  const d = dateObj || new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseNum(str){
  return parseFloat(String(str || '').replace(/,/g, '')) || 0;
}

function formatComma(n, decimals){
  const num = isNaN(n) ? 0 : n;
  return num.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

function getInventory(){
  const list = readStorageJSON(INVENTORY_KEY, []);
  return Array.isArray(list) ? list : [];
}

function saveInventory(inventory){
  return writeStorageJSON(INVENTORY_KEY, inventory);
}

function getAllRecords(){
  const rec = readStorageJSON(RECORDS_KEY, {});
  return rec && !Array.isArray(rec) ? rec : {};
}

function saveAllRecords(records){
  return writeStorageJSON(RECORDS_KEY, records);
}

function getInfoRows(){
  const rows = readStorageJSON(INFO_KEY, []);
  return Array.isArray(rows) ? rows : [];
}

function saveInfoRowsToStorage(rows){
  return writeStorageJSON(INFO_KEY, rows);
}

/* ===== NAVIGATION & PANEL SWITCHING ===== */
const homeLogoTrigger = document.getElementById('homeLogoTrigger');
const headerTabs = document.querySelectorAll('.header-tab');

const heroFigure = document.getElementById('heroFigure');
const panels = {
  inventory: document.getElementById('inventoryPanel'),
  info: document.getElementById('infoPanel')
};

let activeView = 'hero';
let inventorySubView = 'all';

function setActiveHeaderTab(navKey){
  activeView = navKey;
  headerTabs.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.nav === navKey);
  });
}

function showHero(){
  Object.values(panels).forEach(p => {
    p.classList.remove('active');
    p.style.display = 'none';
  });
  heroFigure.style.display = 'flex';
  void heroFigure.offsetWidth;
  heroFigure.classList.remove('hidden');
  setActiveHeaderTab('hero');
  renderDashboard();
}

function showPanel(name, onShow){
  const target = panels[name];
  heroFigure.classList.add('hidden');
  heroFigure.style.display = 'none';

  Object.values(panels).forEach(p => {
    if (p !== target){
      p.classList.remove('active');
      p.style.display = 'none';
    }
  });

  if (onShow) onShow();
  target.style.display = 'flex';
  void target.offsetWidth;
  target.classList.add('active');
  setActiveHeaderTab(name);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function navigateTo(view){
  if (view === 'hero'){
    showHero();
  } else if (view === 'inventory'){
    showPanel('inventory', () => {
      ensureInventorySyncedToByDate();
      refreshAutocompleteLists();
      renderInventoryActiveView();
    });
  } else if (view === 'info'){
    showPanel('info', () => {
      syncInventoryToInfo();
      renderInfoRows();
    });
  }
}

homeLogoTrigger.addEventListener('click', () => navigateTo('hero'));
document.getElementById('dashboardNavBtn').addEventListener('click', () => navigateTo('hero'));
document.getElementById('inventoryNavBtn').addEventListener('click', () => navigateTo('inventory'));
document.getElementById('infoNavBtn').addEventListener('click', () => navigateTo('info'));

document.getElementById('inventoryPanelClose').addEventListener('click', showHero);
document.getElementById('infoPanelClose').addEventListener('click', showHero);

document.getElementById('dashViewInventoryBtn').addEventListener('click', () => navigateTo('inventory'));
document.getElementById('dashViewInfoBtn').addEventListener('click', () => navigateTo('info'));

/* ===== SIMPLE DASHBOARD SUMMARY (100% REAL DATA) ===== */
const kpiProductsEl = document.getElementById('kpiProducts');
const kpiUnitsEl = document.getElementById('kpiUnits');
const kpiValueEl = document.getElementById('kpiValue');
const dashInventoryMetaEl = document.getElementById('dashInventoryMeta');
const dashInfoMetaEl = document.getElementById('dashInfoMeta');

function renderDashboard(){
  const inventory = getInventory();
  const infoRows = getInfoRows();

  const totalUnits = inventory.reduce((sum, item) => sum + parseNum(item.qty), 0);
  const totalValue = inventory.reduce((sum, item) => sum + parseNum(item.total), 0);

  kpiProductsEl.textContent = formatComma(inventory.length, 0);
  kpiUnitsEl.textContent = formatComma(totalUnits, 0);
  kpiValueEl.textContent = formatComma(totalValue, 2);

  dashInventoryMetaEl.textContent = `${inventory.length} item${inventory.length === 1 ? '' : 's'}`;
  dashInfoMetaEl.textContent = `${infoRows.length} note${infoRows.length === 1 ? '' : 's'}`;
}

/* ===== INVENTORY PANEL ===== */
const inventoryTbody = document.getElementById('inventoryTbody');
const inventoryGrandTotal = document.getElementById('inventoryGrandTotal');
const inventoryUnitsSummary = document.getElementById('inventoryUnitsSummary');
const inventoryCountBadge = document.getElementById('inventoryCountBadge');
const inventorySearchInput = document.getElementById('inventorySearchInput');
const inventorySortSelect = document.getElementById('inventorySortSelect');
const printInventoryBtn = document.getElementById('printInventoryBtn');
const saveAsInventoryBtn = document.getElementById('saveAsInventoryBtn');

const inventoryAllView = document.getElementById('inventoryAllView');
const inventoryAddBar = document.getElementById('inventoryAddBar');
const byDateGroupsWrap = document.getElementById('byDateGroupsWrap');
const invViewAllBtn = document.getElementById('invViewAllBtn');
const invViewByDateBtn = document.getElementById('invViewByDateBtn');

const invAddQty = document.getElementById('invAddQty');
const invAddQtyMinus = document.getElementById('invAddQtyMinus');
const invAddQtyPlus = document.getElementById('invAddQtyPlus');
const invAddName = document.getElementById('invAddName');
const invAddCode = document.getElementById('invAddCode');
const invAddCost = document.getElementById('invAddCost');
const invAddTotal = document.getElementById('invAddTotal');
const invAddItemBtn = document.getElementById('invAddItemBtn');

function makeItemKey(name, code){
  return `${String(name || '').trim().toLowerCase()}||${String(code || '').trim().toLowerCase()}`;
}

function syncInventoryToInfo(){
  const inventory = getInventory();
  const existingInfo = getInfoRows();

  const existingByKey = new Map();
  const manualRows = [];

  existingInfo.forEach(row => {
    if (row && row.itemKey){
      if (!existingByKey.has(row.itemKey)){
        existingByKey.set(row.itemKey, row);
      }
    } else if (row && (String(row.text || '').trim() || row.pic)){
      manualRows.push({
        text: String(row.text || ''),
        pic: String(row.pic || '')
      });
    }
  });

  const syncedRows = [];
  const seenKeys = new Set();

  inventory.forEach(item => {
    const name = String(item.name || '').trim();
    const code = String(item.code || '').trim();
    const key = makeItemKey(name, code);
    if ((!name && !code) || seenKeys.has(key)) return;
    seenKeys.add(key);

    const prev = existingByKey.get(key);
    syncedRows.push({
      itemKey: key,
      name,
      code,
      qty: parseNum(item.qty),
      cost: parseNum(item.cost),
      total: parseNum(item.total),
      text: prev ? String(prev.text || '') : '',
      pic: prev ? String(prev.pic || '') : ''
    });
  });

  const nextInfoRows = [...syncedRows, ...manualRows];
  saveInfoRowsToStorage(nextInfoRows);

  if (activeView === 'info'){
    renderInfoRows();
  } else if (activeView === 'hero'){
    renderDashboard();
  }
}

function findInventoryItem(inventory, name, code){
  const n = name.trim().toLowerCase();
  const c = code.trim().toLowerCase();
  return inventory.find(item =>
    String(item.name || '').trim().toLowerCase() === n &&
    String(item.code || '').trim().toLowerCase() === c
  );
}

function mergeIntoInventoryList(inventory, rows){
  rows.forEach(r => {
    const name = String(r.name || '').trim();
    const code = String(r.code || '').trim();
    const qty = parseNum(r.quantity);
    const cost = parseNum(r.cost);
    const total = qty * cost;

    if (!name && !code && qty === 0 && cost === 0) return;

    const existing = findInventoryItem(inventory, name, code);
    if (existing){
      existing.qty = parseNum(existing.qty) + qty;
      existing.total = parseNum(existing.total) + total;
      existing.cost = Math.abs(existing.qty) > 0.001 ? existing.total / existing.qty : cost;
    } else {
      inventory.push({ name, code, qty, cost, total });
    }
  });
}

function subtractFromInventoryList(inventory, rows){
  rows.forEach(r => {
    const name = String(r.name || '').trim();
    const code = String(r.code || '').trim();
    const qty = parseNum(r.quantity);
    const cost = parseNum(r.cost);
    const total = qty * cost;

    if (!name && !code && qty === 0 && cost === 0) return;

    const existing = findInventoryItem(inventory, name, code);
    if (existing){
      existing.qty = parseNum(existing.qty) - qty;
      existing.total = parseNum(existing.total) - total;
      existing.cost = Math.abs(existing.qty) > 0.001 ? existing.total / existing.qty : 0;
    }
  });

  return inventory.filter(item =>
    Math.abs(parseNum(item.qty)) > 0.001 || Math.abs(parseNum(item.total)) > 0.001
  );
}

function renderInventory(){
  const inventory = getInventory();
  const query = inventorySearchInput.value.trim().toLowerCase();
  const sortMode = inventorySortSelect.value;

  let indexed = inventory.map((item, idx) => ({ item, idx }));
  if (query){
    indexed = indexed.filter(({ item }) =>
      String(item.name || '').toLowerCase().includes(query) ||
      String(item.code || '').toLowerCase().includes(query)
    );
  }

  if (sortMode === 'name-asc'){
    indexed.sort((a, b) => String(a.item.name || '').localeCompare(String(b.item.name || '')));
  } else if (sortMode === 'qty-desc'){
    indexed.sort((a, b) => parseNum(b.item.qty) - parseNum(a.item.qty));
  } else if (sortMode === 'total-desc'){
    indexed.sort((a, b) => parseNum(b.item.total) - parseNum(a.item.total));
  }

  inventoryTbody.innerHTML = '';
  let grand = 0;
  let totalUnits = 0;

  inventoryCountBadge.textContent = query
    ? `${indexed.length} of ${inventory.length} items`
    : `${inventory.length} item${inventory.length === 1 ? '' : 's'}`;

  if (indexed.length === 0){
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 7;
    td.className = 'empty-state-cell';
    td.textContent = inventory.length === 0
      ? 'No inventory items yet. Add items above, in "By Date", or import a JSON backup.'
      : 'No items match your search.';
    tr.appendChild(td);
    inventoryTbody.appendChild(tr);
    inventoryGrandTotal.textContent = formatComma(0, 2);
    inventoryUnitsSummary.textContent = '0 total units';
    return;
  }

  indexed.forEach(({ item, idx }, displayIndex) => {
    const qty = parseNum(item.qty);
    const total = parseNum(item.total);
    const cost = parseNum(item.cost);
    grand += total;
    totalUnits += qty;

    const tr = document.createElement('tr');
    tr.dataset.inventoryIndex = String(idx);

    const tdNo = document.createElement('td');
    tdNo.textContent = String(displayIndex + 1);

    const tdQty = document.createElement('td');
    tdQty.className = 'qty-col';

    const stepper = document.createElement('div');
    stepper.className = 'qty-stepper';

    const minusBtn = document.createElement('button');
    minusBtn.type = 'button';
    minusBtn.className = 'qty-step-btn';
    minusBtn.dataset.step = '-1';
    minusBtn.title = 'Decrease quantity';
    minusBtn.setAttribute('aria-label', `Decrease quantity for ${item.name || 'item'}`);
    minusBtn.textContent = '−';

    const qtyInput = document.createElement('input');
    qtyInput.type = 'text';
    qtyInput.inputMode = 'decimal';
    qtyInput.className = 'qty-step-input';
    qtyInput.setAttribute('aria-label', `Quantity for ${item.name || 'item'}`);
    qtyInput.value = formatComma(qty, 0);

    const plusBtn = document.createElement('button');
    plusBtn.type = 'button';
    plusBtn.className = 'qty-step-btn';
    plusBtn.dataset.step = '1';
    plusBtn.title = 'Increase quantity';
    plusBtn.setAttribute('aria-label', `Increase quantity for ${item.name || 'item'}`);
    plusBtn.textContent = '+';

    stepper.append(minusBtn, qtyInput, plusBtn);
    tdQty.appendChild(stepper);

    const tdName = document.createElement('td');
    tdName.className = 'cell-text';
    tdName.textContent = item.name || '';

    const tdCode = document.createElement('td');
    tdCode.className = 'cell-text';
    tdCode.textContent = item.code || '';

    const tdCost = document.createElement('td');
    tdCost.className = 'cost-col';
    const costInput = document.createElement('input');
    costInput.type = 'text';
    costInput.inputMode = 'decimal';
    costInput.className = 'cost-edit-input';
    costInput.placeholder = '0.00';
    costInput.title = 'Click to edit unit cost';
    costInput.setAttribute('aria-label', `Unit cost for ${item.name || 'item'}`);
    costInput.value = formatComma(cost, 2);
    tdCost.appendChild(costInput);

    const tdTotal = document.createElement('td');
    tdTotal.className = 'cell-text total-col';
    tdTotal.textContent = formatComma(total, 2);

    const tdRemove = document.createElement('td');
    const btnRemove = document.createElement('button');
    btnRemove.type = 'button';
    btnRemove.className = 'row-remove';
    btnRemove.title = 'Remove item';
    btnRemove.setAttribute('aria-label', `Remove ${item.name || 'item'}`);
    btnRemove.textContent = '×';
    tdRemove.appendChild(btnRemove);

    tr.append(tdNo, tdQty, tdName, tdCode, tdCost, tdTotal, tdRemove);
    inventoryTbody.appendChild(tr);
  });

  inventoryGrandTotal.textContent = formatComma(grand, 2);
  inventoryUnitsSummary.textContent = `${formatComma(totalUnits, 0)} total units`;
}

function updateInventoryFooterTotals(inventory){
  let grand = 0;
  let totalUnits = 0;
  inventory.forEach(item => {
    grand += parseNum(item.total);
    totalUnits += parseNum(item.qty);
  });
  inventoryGrandTotal.textContent = formatComma(grand, 2);
  inventoryUnitsSummary.textContent = `${formatComma(totalUnits, 0)} total units`;
}

function applyInventoryQtyChange(tr, index, rawNextQty){
  const inventory = getInventory();
  const item = inventory[index];
  if (!item) return;

  const oldQty = parseNum(item.qty);
  const nextQty = Math.max(0, rawNextQty);
  const delta = nextQty - oldQty;
  const cost = parseNum(item.cost);
  item.qty = nextQty;
  item.total = nextQty * cost;

  if (!saveInventory(inventory)) return;
  recordItemDeltaByDate(item.name, item.code, delta, cost);
  syncInventoryToInfo();

  const qtyInput = tr.querySelector('.qty-step-input');
  if (qtyInput) qtyInput.value = formatComma(nextQty, 0);
  const totalCell = tr.querySelector('.total-col');
  if (totalCell) totalCell.textContent = formatComma(item.total, 2);
  updateInventoryFooterTotals(inventory);
}

function applyInventoryCostChange(tr, index, rawNextCost, shouldFormat){
  const inventory = getInventory();
  const item = inventory[index];
  if (!item) return;

  const nextCost = Math.max(0, rawNextCost);
  const qty = parseNum(item.qty);
  item.cost = nextCost;
  item.total = qty * nextCost;

  if (!saveInventory(inventory)) return;
  updateItemCostInByDate(item.name, item.code, nextCost);
  syncInventoryToInfo();

  if (shouldFormat){
    const costInput = tr.querySelector('.cost-edit-input');
    if (costInput) costInput.value = formatComma(nextCost, 2);
  }
  const totalCell = tr.querySelector('.total-col');
  if (totalCell) totalCell.textContent = formatComma(item.total, 2);
  updateInventoryFooterTotals(inventory);
}

function updateInvAddTotal(){
  const qty = Math.max(0, parseNum(invAddQty.value));
  const cost = Math.max(0, parseNum(invAddCost.value));
  invAddTotal.textContent = formatComma(qty * cost, 2);
}

function tryAutofillInvAdd(changedField){
  const inventory = getInventory();
  if (!inventory.length) return;

  if (changedField === 'name'){
    const val = invAddName.value.trim().toLowerCase();
    if (!val) return;
    const match = inventory.find(i => String(i.name || '').trim().toLowerCase() === val);
    if (match){
      if (!invAddCode.value.trim() && match.code) invAddCode.value = match.code;
      if (!invAddCost.value.trim() && parseNum(match.cost) > 0){
        invAddCost.value = formatComma(parseNum(match.cost), 2);
        updateInvAddTotal();
      }
    }
  } else if (changedField === 'code'){
    const val = invAddCode.value.trim().toLowerCase();
    if (!val) return;
    const match = inventory.find(i => String(i.code || '').trim().toLowerCase() === val);
    if (match){
      if (!invAddName.value.trim() && match.name) invAddName.value = match.name;
      if (!invAddCost.value.trim() && parseNum(match.cost) > 0){
        invAddCost.value = formatComma(parseNum(match.cost), 2);
        updateInvAddTotal();
      }
    }
  }
}

async function addItemFromInventoryBar(){
  const name = invAddName.value.trim();
  const code = invAddCode.value.trim();
  const qty = Math.max(0, parseNum(invAddQty.value));

  if (!name && !code){
    await showAlert('Please enter an Item Name or Name Code before adding.');
    invAddName.focus();
    return;
  }

  const inventory = getInventory().map(item => ({ ...item }));
  const existing = findInventoryItem(inventory, name, code);
  const rawCost = invAddCost.value.trim();
  const cost = rawCost === '' && existing
    ? parseNum(existing.cost)
    : Math.max(0, parseNum(rawCost));

  mergeIntoInventoryList(inventory, [{ quantity: qty, name, code, cost }]);
  if (!saveInventory(inventory)) return;

  recordItemDeltaByDate(name, code, qty, cost);
  syncInventoryToInfo();
  refreshAutocompleteLists();
  renderInventoryActiveView();

  const label = name || code;
  showToast(
    existing
      ? `Updated "${label}" (+${formatComma(qty, 0)} qty) & synced to Info.`
      : `Added "${label}" to Inventory & synced to Info!`,
    'success'
  );

  invAddQty.value = '1';
  invAddName.value = '';
  invAddCode.value = '';
  invAddCost.value = '';
  updateInvAddTotal();
  invAddName.focus();
}

invAddQtyMinus.addEventListener('click', () => {
  const next = Math.max(0, parseNum(invAddQty.value) - 1);
  invAddQty.value = formatComma(next, 0);
  updateInvAddTotal();
});

invAddQtyPlus.addEventListener('click', () => {
  const next = Math.max(0, parseNum(invAddQty.value) + 1);
  invAddQty.value = formatComma(next, 0);
  updateInvAddTotal();
});

invAddQty.addEventListener('input', updateInvAddTotal);
invAddCost.addEventListener('input', updateInvAddTotal);
invAddName.addEventListener('input', () => tryAutofillInvAdd('name'));
invAddCode.addEventListener('input', () => tryAutofillInvAdd('code'));

invAddQty.addEventListener('focusout', () => {
  const val = Math.max(0, parseNum(invAddQty.value));
  invAddQty.value = formatComma(val, 0);
  updateInvAddTotal();
});

invAddCost.addEventListener('focusout', () => {
  if (invAddCost.value.trim() !== ''){
    invAddCost.value = formatComma(Math.max(0, parseNum(invAddCost.value)), 2);
  }
  updateInvAddTotal();
});

[invAddQty, invAddName, invAddCode, invAddCost].forEach(inp => {
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter'){
      e.preventDefault();
      addItemFromInventoryBar();
    }
  });
});

invAddItemBtn.addEventListener('click', addItemFromInventoryBar);

function renderInventoryActiveView(){
  if (inventorySubView === 'byDate'){
    renderByDateGroups();
  } else {
    renderInventory();
  }
}

function setInventorySubView(mode){
  inventorySubView = mode === 'byDate' ? 'byDate' : 'all';
  const isByDate = inventorySubView === 'byDate';

  invViewAllBtn.classList.toggle('active', !isByDate);
  invViewAllBtn.setAttribute('aria-selected', String(!isByDate));
  invViewByDateBtn.classList.toggle('active', isByDate);
  invViewByDateBtn.setAttribute('aria-selected', String(isByDate));

  inventoryAllView.hidden = isByDate;
  inventoryAddBar.hidden = isByDate;
  byDateGroupsWrap.hidden = !isByDate;
  inventorySortSelect.hidden = isByDate;

  renderInventoryActiveView();
}

invViewAllBtn.addEventListener('click', () => setInventorySubView('all'));
invViewByDateBtn.addEventListener('click', () => setInventorySubView('byDate'));

inventorySearchInput.addEventListener('input', renderInventoryActiveView);
inventorySortSelect.addEventListener('change', renderInventory);

inventoryTbody.addEventListener('click', async (e) => {
  const stepBtn = e.target.closest('.qty-step-btn');
  if (stepBtn){
    const tr = stepBtn.closest('tr');
    const index = Number(tr.dataset.inventoryIndex);
    const inventory = getInventory();
    const item = inventory[index];
    if (!item) return;

    const delta = Number(stepBtn.dataset.step) || 0;
    const nextQty = Math.max(0, parseNum(item.qty) + delta);
    applyInventoryQtyChange(tr, index, nextQty);
    return;
  }

  if (!e.target.classList.contains('row-remove')) return;

  const tr = e.target.closest('tr');
  const index = Number(tr.dataset.inventoryIndex);
  const inventory = getInventory();
  const targetItem = inventory[index];
  if (!targetItem) return;

  const label = targetItem.name || targetItem.code || 'this item';
  const confirmed = await showConfirm(`Remove "${label}" from Inventory? This will also remove its synced entry from Info.`);
  if (!confirmed) return;

  inventory.splice(index, 1);
  if (!saveInventory(inventory)) return;
  removeItemFromByDate(targetItem.name, targetItem.code);
  syncInventoryToInfo();
  refreshAutocompleteLists();
  renderInventory();
  showToast('Item removed from Inventory, By Date & Info.', 'success');
});

inventoryTbody.addEventListener('focusin', (e) => {
  if (e.target.classList.contains('qty-step-input') || e.target.classList.contains('cost-edit-input')){
    e.target.select();
  }
});

inventoryTbody.addEventListener('input', (e) => {
  if (!e.target.classList.contains('cost-edit-input')) return;
  const tr = e.target.closest('tr');
  const index = Number(tr.dataset.inventoryIndex);
  const nextCost = Math.max(0, parseNum(e.target.value));
  applyInventoryCostChange(tr, index, nextCost, false);
});

inventoryTbody.addEventListener('change', (e) => {
  const tr = e.target.closest('tr');
  if (!tr) return;
  const index = Number(tr.dataset.inventoryIndex);

  if (e.target.classList.contains('qty-step-input')){
    const nextQty = Math.max(0, parseNum(e.target.value));
    applyInventoryQtyChange(tr, index, nextQty);
    return;
  }

  if (e.target.classList.contains('cost-edit-input')){
    const nextCost = Math.max(0, parseNum(e.target.value));
    applyInventoryCostChange(tr, index, nextCost, true);
  }
});

inventoryTbody.addEventListener('keydown', (e) => {
  if ((e.target.classList.contains('qty-step-input') || e.target.classList.contains('cost-edit-input')) && e.key === 'Enter'){
    e.preventDefault();
    e.target.blur();
  }
});

printInventoryBtn.addEventListener('click', async () => {
  const ok = await showConfirm('Print the current inventory list?');
  if (!ok) return;
  window.print();
});

function buildInventoryExcelHTML(){
  const inventory = getInventory();
  let grand = 0;

  const rowsHTML = inventory.map((item, i) => {
    const qty = parseNum(item.qty);
    const cost = parseNum(item.cost);
    const total = parseNum(item.total);
    grand += total;
    return `
      <tr>
        <td style="text-align:center;border:1px solid #000;">${i + 1}</td>
        <td style="border:1px solid #000;">${formatComma(qty, 0)}</td>
        <td style="border:1px solid #000;">${escapeHTML(item.name || '')}</td>
        <td style="border:1px solid #000;">${escapeHTML(item.code || '')}</td>
        <td style="text-align:center;border:1px solid #000;">${formatComma(cost, 2)}</td>
        <td style="text-align:center;border:1px solid #000;">${formatComma(total, 2)}</td>
      </tr>`;
  }).join('');

  return `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="UTF-8"></head>
    <body>
      <table style="border-collapse:collapse;font-family:'Times New Roman',serif;font-size:13px;">
        <tr style="background:#eae6da;font-weight:bold;">
          <th style="border:1px solid #000;padding:6px;">No.</th>
          <th style="border:1px solid #000;padding:6px;">Quantity</th>
          <th style="border:1px solid #000;padding:6px;">Name</th>
          <th style="border:1px solid #000;padding:6px;">Name Code</th>
          <th style="border:1px solid #000;padding:6px;">Cost</th>
          <th style="border:1px solid #000;padding:6px;">Total Amount</th>
        </tr>
        ${rowsHTML}
        <tr style="background:#eae6da;font-weight:bold;">
          <td colspan="4" style="border:1px solid #000;padding:6px;text-align:right;">Grand Total</td>
          <td style="border:1px solid #000;padding:6px;"></td>
          <td style="border:1px solid #000;padding:6px;text-align:center;">${formatComma(grand, 2)}</td>
        </tr>
      </table>
    </body>
    </html>`;
}

async function saveTextFileWithPicker(content, suggestedName, mimeType, acceptExt, description){
  if (window.showSaveFilePicker){
    try{
      const handle = await window.showSaveFilePicker({
        suggestedName,
        types: [{
          description,
          accept: { [mimeType]: [acceptExt] }
        }]
      });
      const writable = await handle.createWritable();
      await writable.write(content);
      await writable.close();
      return true;
    } catch (err){
      if (err && err.name === 'AbortError') return false;
      await showAlert('Could not save the file. Please try again.');
      return false;
    }
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = suggestedName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return true;
}

saveAsInventoryBtn.addEventListener('click', async () => {
  const ok = await showConfirm('Save the current inventory as an Excel (.xls) file?');
  if (!ok) return;

  const html = buildInventoryExcelHTML();
  const saved = await saveTextFileWithPicker(
    html,
    'tabuko-inventory.xls',
    'application/vnd.ms-excel',
    '.xls',
    'Excel file'
  );
  if (saved) showToast('Excel file saved!', 'success');
});

/* ===== INFO PANEL (Auto-Synced + Description + Picture + Search + Lightbox) ===== */
const infoTbody = document.getElementById('infoTbody');
const addInfoRowBtn = document.getElementById('addInfoRowBtn');
const saveInfoBtn = document.getElementById('saveInfoBtn');
const infoSaveStatus = document.getElementById('infoSaveStatus');
const infoSearchInput = document.getElementById('infoSearchInput');
const infoSortSelect = document.getElementById('infoSortSelect');
const infoCountBadge = document.getElementById('infoCountBadge');

let infoAutoSaveTimer = null;

function updateInfoCountBadge(){
  const total = infoTbody.querySelectorAll('tr[data-info-row="1"]').length;
  infoCountBadge.textContent = `${total} entr${total === 1 ? 'y' : 'ies'}`;
}

function renumberInfoRows(){
  let num = 1;
  infoTbody.querySelectorAll('tr[data-info-row="1"]').forEach(tr => {
    const noCell = tr.querySelector('.info-row-no');
    if (noCell) noCell.textContent = String(num++);
  });
}

function getOrderedInfoRows(rows, sortMode){
  const synced = [];
  const manual = [];

  rows.forEach(r => {
    if (r && r.itemKey){
      synced.push(r);
    } else if (r){
      manual.push(r);
    }
  });

  if (sortMode === 'name-asc'){
    synced.sort((a, b) =>
      String(a.name || a.code || '').localeCompare(
        String(b.name || b.code || ''),
        undefined,
        { numeric: true, sensitivity: 'base' }
      )
    );
    return [...synced, ...manual];
  }

  if (sortMode === 'qty-desc'){
    synced.sort((a, b) => parseNum(b.qty) - parseNum(a.qty));
    return [...synced, ...manual];
  }

  return rows;
}

function resizeImageToDataURL(file, maxSize){
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(reader.result);
      img.onload = () => {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h || (w <= maxSize && h <= maxSize && file.size <= 120 * 1024)){
          resolve(reader.result);
          return;
        }
        const scale = Math.min(1, maxSize / Math.max(w, h));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx){
          resolve(reader.result);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function createInfoRow(data){
  data = data || { text: '', pic: '' };
  const hasPic = Boolean(data.pic);
  const isSynced = Boolean(data.itemKey);

  const tr = document.createElement('tr');
  tr.dataset.infoRow = '1';
  if (isSynced){
    tr.dataset.itemKey = data.itemKey;
    tr.dataset.name = data.name || '';
    tr.dataset.code = data.code || '';
    tr.dataset.qty = String(parseNum(data.qty));
    tr.dataset.cost = String(parseNum(data.cost));
    tr.dataset.total = String(parseNum(data.total));
  }

  const tdNo = document.createElement('td');
  tdNo.className = 'info-row-no';

  const tdText = document.createElement('td');
  tdText.className = 'info-text-cell';

  if (isSynced){
    const header = document.createElement('div');
    header.className = 'info-item-header';

    const titleGroup = document.createElement('div');
    titleGroup.className = 'info-item-title-group';

    const nameEl = document.createElement('span');
    nameEl.className = 'info-item-name';
    nameEl.textContent = data.name || data.code || 'Unnamed Item';
    titleGroup.appendChild(nameEl);

    if (data.code){
      const codePill = document.createElement('span');
      codePill.className = 'info-code-pill';
      codePill.textContent = data.code;
      titleGroup.appendChild(codePill);
    }

    const metrics = document.createElement('div');
    metrics.className = 'info-item-metrics';

    const qtyNum = parseNum(data.qty);
    const stockPill = document.createElement('span');
    stockPill.className = `info-stock-pill ${qtyNum > 0 ? 'in-stock' : 'out-of-stock'}`;
    stockPill.textContent = `Qty: ${formatComma(qtyNum, 0)}`;
    metrics.appendChild(stockPill);

    const costPill = document.createElement('span');
    costPill.className = 'info-metric-pill';
    costPill.textContent = `Cost: ${formatComma(parseNum(data.cost), 2)}`;
    metrics.appendChild(costPill);

    const totalPill = document.createElement('span');
    totalPill.className = 'info-metric-pill';
    totalPill.textContent = `Total: ${formatComma(parseNum(data.total), 2)}`;
    metrics.appendChild(totalPill);

    header.append(titleGroup, metrics);
    tdText.appendChild(header);
  }

  const textarea = document.createElement('textarea');
  textarea.className = 'info-text';
  textarea.placeholder = isSynced
    ? 'Add item description, specifications, or notes...'
    : 'Enter item description, part number, or notes...';
  textarea.value = data.text || '';
  tdText.appendChild(textarea);

  const tdPic = document.createElement('td');
  tdPic.className = 'info-pic-cell';

  const picStack = document.createElement('div');
  picStack.className = 'info-pic-stack';

  const label = document.createElement('label');
  label.className = 'info-pic-box';
  label.title = hasPic ? 'Click to change photo' : 'Click to add photo';

  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.className = 'info-pic-input';
  input.hidden = true;

  const img = document.createElement('img');
  img.className = 'info-pic-preview';
  img.alt = 'Item photo';
  if (hasPic){
    img.src = data.pic;
    img.style.display = 'block';
  } else {
    img.style.display = 'none';
  }

  const placeholder = document.createElement('span');
  placeholder.className = 'info-pic-placeholder';
  placeholder.textContent = '+ Add Photo';
  placeholder.style.display = hasPic ? 'none' : 'flex';

  label.append(input, img, placeholder);

  const actions = document.createElement('div');
  actions.className = 'info-pic-actions';
  actions.style.display = hasPic ? 'flex' : 'none';

  const zoomBtn = document.createElement('button');
  zoomBtn.type = 'button';
  zoomBtn.className = 'info-mini-btn info-pic-zoom';
  zoomBtn.textContent = 'View';

  const clearPicBtn = document.createElement('button');
  clearPicBtn.type = 'button';
  clearPicBtn.className = 'info-mini-btn danger info-pic-clear';
  clearPicBtn.textContent = 'Clear';

  actions.append(zoomBtn, clearPicBtn);
  picStack.append(label, actions);
  tdPic.appendChild(picStack);

  const tdRemove = document.createElement('td');
  const btnRemove = document.createElement('button');
  btnRemove.type = 'button';
  btnRemove.className = 'row-remove';
  btnRemove.title = 'Remove row';
  btnRemove.setAttribute('aria-label', 'Remove info row');
  btnRemove.textContent = '×';
  tdRemove.appendChild(btnRemove);

  tr.append(tdNo, tdText, tdPic, tdRemove);
  infoTbody.appendChild(tr);
  renumberInfoRows();
  updateInfoCountBadge();
  return tr;
}

function collectInfoRowsFromDOM(){
  const rows = [];
  infoTbody.querySelectorAll('tr[data-info-row="1"]').forEach(tr => {
    const text = tr.querySelector('.info-text').value;
    const img = tr.querySelector('.info-pic-preview');
    const pic = img.style.display !== 'none' ? img.src : '';

    if (tr.dataset.itemKey){
      rows.push({
        itemKey: tr.dataset.itemKey,
        name: tr.dataset.name || '',
        code: tr.dataset.code || '',
        qty: parseNum(tr.dataset.qty),
        cost: parseNum(tr.dataset.cost),
        total: parseNum(tr.dataset.total),
        text,
        pic
      });
    } else if (text.trim() || pic){
      rows.push({ text, pic });
    }
  });
  return rows;
}

function persistInfoFromDOM(statusLabel){
  const rows = collectInfoRowsFromDOM();
  if (!saveInfoRowsToStorage(rows)) return false;
  if (statusLabel){
    infoSaveStatus.textContent = statusLabel;
    infoSaveStatus.classList.add('show');
    setTimeout(() => infoSaveStatus.classList.remove('show'), 1800);
  }
  return true;
}

function scheduleInfoAutoSave(){
  clearTimeout(infoAutoSaveTimer);
  infoAutoSaveTimer = setTimeout(() => {
    persistInfoFromDOM('Auto-saved');
  }, 350);
}

function applyInfoFilter(){
  const q = infoSearchInput.value.trim().toLowerCase();
  infoTbody.querySelectorAll('tr[data-info-row="1"]').forEach(tr => {
    const text = tr.querySelector('.info-text').value.toLowerCase();
    const name = (tr.dataset.name || '').toLowerCase();
    const code = (tr.dataset.code || '').toLowerCase();
    const matches = !q || text.includes(q) || name.includes(q) || code.includes(q);
    tr.style.display = matches ? '' : 'none';
  });
}

function renderInfoRows(){
  infoTbody.innerHTML = '';
  const rows = getOrderedInfoRows(getInfoRows(), infoSortSelect ? infoSortSelect.value : 'name-asc');
  if (rows.length){
    rows.forEach(r => createInfoRow(r));
  } else {
    createInfoRow();
  }
  applyInfoFilter();
  renumberInfoRows();
  updateInfoCountBadge();
}

infoSearchInput.addEventListener('input', applyInfoFilter);
if (infoSortSelect){
  infoSortSelect.addEventListener('change', renderInfoRows);
}

addInfoRowBtn.addEventListener('click', () => {
  infoSearchInput.value = '';
  applyInfoFilter();
  const tr = createInfoRow();
  tr.querySelector('.info-text').focus();
});

infoTbody.addEventListener('input', (e) => {
  if (e.target.classList.contains('info-text')){
    scheduleInfoAutoSave();
  }
});

infoTbody.addEventListener('change', async (e) => {
  if (!e.target.classList.contains('info-pic-input')) return;
  const file = e.target.files[0];
  if (!file) return;

  try{
    const dataUrl = await resizeImageToDataURL(file, 640);
    const tr = e.target.closest('tr');
    const img = tr.querySelector('.info-pic-preview');
    const placeholder = tr.querySelector('.info-pic-placeholder');
    const actions = tr.querySelector('.info-pic-actions');
    img.src = dataUrl;
    img.style.display = 'block';
    placeholder.style.display = 'none';
    actions.style.display = 'flex';
    persistInfoFromDOM('Auto-saved');
  } catch (err){
    await showAlert('Could not load the selected image.');
  }
});

infoTbody.addEventListener('click', async (e) => {
  const tr = e.target.closest('tr');
  if (!tr) return;

  if (e.target.classList.contains('info-pic-zoom')){
    const img = tr.querySelector('.info-pic-preview');
    const caption = tr.dataset.name || tr.querySelector('.info-text').value.trim();
    if (img && img.src && img.style.display !== 'none'){
      openLightbox(img.src, caption || 'Equipment Photo');
    }
    return;
  }

  if (e.target.classList.contains('info-pic-clear')){
    const img = tr.querySelector('.info-pic-preview');
    const placeholder = tr.querySelector('.info-pic-placeholder');
    const actions = tr.querySelector('.info-pic-actions');
    const fileInput = tr.querySelector('.info-pic-input');
    img.removeAttribute('src');
    img.style.display = 'none';
    placeholder.style.display = 'flex';
    actions.style.display = 'none';
    fileInput.value = '';
    persistInfoFromDOM('Auto-saved');
    return;
  }

  if (e.target.classList.contains('row-remove')){
    const isSynced = Boolean(tr.dataset.itemKey);
    const hasContent = isSynced ||
      tr.querySelector('.info-text').value.trim() !== '' ||
      tr.querySelector('.info-pic-preview').style.display !== 'none';

    if (hasContent){
      const label = tr.dataset.name || 'this Info row';
      const msg = isSynced
        ? `Remove "${label}" from Info? (It will re-sync automatically if updated in Inventory.)`
        : 'Remove this Info row?';
      const confirmed = await showConfirm(msg);
      if (!confirmed) return;
    }

    tr.remove();
    persistInfoFromDOM('Auto-saved');
    if (infoTbody.children.length === 0){
      createInfoRow();
    }
    renumberInfoRows();
    updateInfoCountBadge();
  }
});

saveInfoBtn.addEventListener('click', async () => {
  if (!persistInfoFromDOM('Saved!')) return;
  showToast('Info entries saved!', 'success');
});

/* ===== ORGANIZED BY-DATE VIEW (inside Inventory tab) ===== */
const itemNameSuggestions = document.getElementById('itemNameSuggestions');
const itemCodeSuggestions = document.getElementById('itemCodeSuggestions');

function refreshAutocompleteLists(){
  const inventory = getInventory();
  const seenNames = new Set();
  const seenCodes = new Set();

  itemNameSuggestions.innerHTML = '';
  itemCodeSuggestions.innerHTML = '';

  inventory.forEach(item => {
    const name = String(item.name || '').trim();
    const code = String(item.code || '').trim();
    if (name && !seenNames.has(name.toLowerCase())){
      seenNames.add(name.toLowerCase());
      const opt = document.createElement('option');
      opt.value = name;
      if (code) opt.label = code;
      itemNameSuggestions.appendChild(opt);
    }
    if (code && !seenCodes.has(code.toLowerCase())){
      seenCodes.add(code.toLowerCase());
      const opt = document.createElement('option');
      opt.value = code;
      if (name) opt.label = name;
      itemCodeSuggestions.appendChild(opt);
    }
  });
}

function recordItemDeltaByDate(name, code, qtyDelta, cost, dateOverride){
  const cleanName = String(name || '').trim();
  const cleanCode = String(code || '').trim();
  if (!cleanName && !cleanCode) return;

  const date = dateOverride || getLocalDateString();
  const records = getAllRecords();
  const rows = Array.isArray(records[date]) ? records[date].map(r => ({ ...r })) : [];
  const targetKey = makeItemKey(cleanName, cleanCode);

  const existingIdx = rows.findIndex(r => makeItemKey(r.name, r.code) === targetKey);
  if (existingIdx !== -1){
    const existingRow = rows[existingIdx];
    const nextQty = Math.max(0, parseNum(existingRow.quantity) + qtyDelta);
    existingRow.quantity = nextQty;
    if (cost !== undefined && cost !== null){
      existingRow.cost = Math.max(0, parseNum(cost));
    }
  } else if (qtyDelta > 0 || cleanName || cleanCode){
    rows.push({
      quantity: Math.max(0, qtyDelta),
      name: cleanName,
      code: cleanCode,
      cost: Math.max(0, parseNum(cost))
    });
  }

  if (rows.length){
    records[date] = rows;
  } else {
    delete records[date];
  }
  saveAllRecords(records);

  if (activeView === 'inventory' && inventorySubView === 'byDate'){
    renderByDateGroups();
  }
}

function updateItemCostInByDate(name, code, newCost){
  const targetKey = makeItemKey(name, code);
  const records = getAllRecords();
  const dates = Object.keys(records).sort().reverse();
  const costVal = Math.max(0, parseNum(newCost));
  let updated = false;

  for (const d of dates){
    const rows = Array.isArray(records[d]) ? records[d] : [];
    for (const r of rows){
      if (makeItemKey(r.name, r.code) === targetKey){
        r.cost = costVal;
        updated = true;
      }
    }
  }

  if (updated){
    saveAllRecords(records);
    if (activeView === 'inventory' && inventorySubView === 'byDate'){
      renderByDateGroups();
    }
  }
}

function removeItemFromByDate(name, code){
  const targetKey = makeItemKey(name, code);
  const records = getAllRecords();
  let changed = false;

  Object.keys(records).forEach(d => {
    const rows = Array.isArray(records[d]) ? records[d] : [];
    const filtered = rows.filter(r => makeItemKey(r.name, r.code) !== targetKey);
    if (filtered.length !== rows.length){
      changed = true;
      if (filtered.length){
        records[d] = filtered;
      } else {
        delete records[d];
      }
    }
  });

  if (changed){
    saveAllRecords(records);
    if (activeView === 'inventory' && inventorySubView === 'byDate'){
      renderByDateGroups();
    }
  }
}

function ensureInventorySyncedToByDate(){
  const inventory = getInventory();
  if (!inventory.length) return;

  const records = getAllRecords();
  const recordedQtyByKey = new Map();

  Object.keys(records).forEach(d => {
    const rows = Array.isArray(records[d]) ? records[d] : [];
    rows.forEach(r => {
      const key = makeItemKey(r.name, r.code);
      recordedQtyByKey.set(key, (recordedQtyByKey.get(key) || 0) + parseNum(r.quantity));
    });
  });

  const today = getLocalDateString();
  const todayRows = Array.isArray(records[today]) ? records[today].map(r => ({ ...r })) : [];
  let changed = false;

  inventory.forEach(item => {
    const name = String(item.name || '').trim();
    const code = String(item.code || '').trim();
    const key = makeItemKey(name, code);
    if (!name && !code) return;

    if (!recordedQtyByKey.has(key)){
      todayRows.push({
        quantity: Math.max(0, parseNum(item.qty)),
        name,
        code,
        cost: Math.max(0, parseNum(item.cost))
      });
      recordedQtyByKey.set(key, Math.max(0, parseNum(item.qty)));
      changed = true;
    }
  });

  if (changed){
    records[today] = todayRows;
    saveAllRecords(records);
  }
}

function renderByDateGroups(){
  const records = getAllRecords();
  const allDates = Object.keys(records).sort().reverse();
  const query = inventorySearchInput.value.trim().toLowerCase();
  const today = getLocalDateString();

  byDateGroupsWrap.innerHTML = '';

  let visibleDatesCount = 0;
  let allDatesUnits = 0;
  let allDatesGrand = 0;

  allDates.forEach(date => {
    const rows = Array.isArray(records[date]) ? records[date] : [];
    const dateMatches = query && date.toLowerCase().includes(query);

    const indexedRows = rows
      .map((row, rowIndex) => ({ row, rowIndex }))
      .filter(({ row }) => {
        if (!query || dateMatches) return true;
        return String(row.name || '').toLowerCase().includes(query) ||
               String(row.code || '').toLowerCase().includes(query);
      });

    if (indexedRows.length === 0) return;

    visibleDatesCount++;

    let dateUnits = 0;
    let dateSubtotal = 0;
    indexedRows.forEach(({ row }) => {
      const q = parseNum(row.quantity);
      const c = parseNum(row.cost);
      dateUnits += q;
      dateSubtotal += q * c;
    });
    allDatesUnits += dateUnits;
    allDatesGrand += dateSubtotal;

    const groupEl = document.createElement('div');
    groupEl.className = 'bydate-group';
    groupEl.dataset.date = date;

    const headerEl = document.createElement('div');
    headerEl.className = 'bydate-group-header';

    const titleEl = document.createElement('div');
    titleEl.className = 'bydate-group-title';

    const dateText = document.createElement('span');
    dateText.className = 'bydate-group-date';
    dateText.textContent = date;
    titleEl.appendChild(dateText);

    if (date === today){
      const todayPill = document.createElement('span');
      todayPill.className = 'bydate-today-pill';
      todayPill.textContent = 'Today';
      titleEl.appendChild(todayPill);
    }

    const itemCountPill = document.createElement('span');
    itemCountPill.className = 'count-badge';
    itemCountPill.textContent = `${indexedRows.length} item${indexedRows.length === 1 ? '' : 's'}`;
    titleEl.appendChild(itemCountPill);

    const summaryEl = document.createElement('div');
    summaryEl.className = 'bydate-group-summary';
    summaryEl.innerHTML = `<span class="bydate-group-units">${formatComma(dateUnits, 0)} units</span><span>&middot;</span><span>Subtotal: <strong class="bydate-group-subtotal">${formatComma(dateSubtotal, 2)}</strong></span>`;

    headerEl.append(titleEl, summaryEl);

    const tableWrap = document.createElement('div');
    tableWrap.className = 'panel-table-wrap';

    const table = document.createElement('table');
    table.className = 'data-table bydate-group-table';

    const thead = document.createElement('thead');
    thead.innerHTML = '<tr><th>No.</th><th>Qty</th><th>Name</th><th>Name Code</th><th>Unit Cost</th><th>Total</th></tr>';

    const tbody = document.createElement('tbody');

    indexedRows.forEach(({ row }, displayIdx) => {
      const qty = Math.max(0, parseNum(row.quantity));
      const cost = Math.max(0, parseNum(row.cost));
      const total = qty * cost;

      const tr = document.createElement('tr');

      const tdNo = document.createElement('td');
      tdNo.textContent = String(displayIdx + 1);

      const tdQty = document.createElement('td');
      tdQty.className = 'cell-text qty-col';
      tdQty.textContent = formatComma(qty, 0);

      const tdName = document.createElement('td');
      tdName.className = 'cell-text';
      tdName.textContent = row.name || '';

      const tdCode = document.createElement('td');
      tdCode.className = 'cell-text';
      tdCode.textContent = row.code || '';

      const tdCost = document.createElement('td');
      tdCost.className = 'cell-text cost-col';
      tdCost.textContent = formatComma(cost, 2);

      const tdTotal = document.createElement('td');
      tdTotal.className = 'cell-text total-col';
      tdTotal.textContent = formatComma(total, 2);

      tr.append(tdNo, tdQty, tdName, tdCode, tdCost, tdTotal);
      tbody.appendChild(tr);
    });

    table.append(thead, tbody);
    tableWrap.appendChild(table);
    groupEl.append(headerEl, tableWrap);
    byDateGroupsWrap.appendChild(groupEl);
  });

  if (visibleDatesCount === 0){
    const empty = document.createElement('div');
    empty.className = 'bydate-empty-state';
    empty.textContent = allDates.length === 0
      ? 'No items recorded yet. Add an item above — it will be tracked by date automatically.'
      : 'No recorded items match your search.';
    byDateGroupsWrap.appendChild(empty);
  }

  inventoryCountBadge.textContent = query
    ? `${visibleDatesCount} of ${allDates.length} date${allDates.length === 1 ? '' : 's'}`
    : `${allDates.length} date${allDates.length === 1 ? '' : 's'}`;
  inventoryUnitsSummary.textContent = `${formatComma(allDatesUnits, 0)} total units`;
  inventoryGrandTotal.textContent = formatComma(allDatesGrand, 2);
}

/* ===== BACKUP EXPORT / IMPORT (.json) ===== */
const exportBackupBtn = document.getElementById('exportBackupBtn');
const importBackupBtn = document.getElementById('importBackupBtn');
const importBackupInput = document.getElementById('importBackupInput');

exportBackupBtn.addEventListener('click', async () => {
  const payload = {
    app: 'Tabuko Energy Network Corporation - Inventory System',
    version: 1,
    exportedAt: new Date().toISOString(),
    inventory: getInventory(),
    byDateRecords: getAllRecords(),
    infoRows: getInfoRows()
  };

  const saved = await saveTextFileWithPicker(
    JSON.stringify(payload, null, 2),
    `tabuko-backup-${getLocalDateString()}.json`,
    'application/json',
    '.json',
    'JSON Backup'
  );
  if (saved) showToast('Backup exported!', 'success');
});

importBackupBtn.addEventListener('click', () => {
  importBackupInput.value = '';
  importBackupInput.click();
});

importBackupInput.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  try{
    const text = await file.text();
    const data = JSON.parse(text);
    if (!data || typeof data !== 'object'){
      await showAlert('Invalid backup file format.');
      return;
    }

    const inventory = Array.isArray(data.inventory) ? data.inventory : [];
    const byDateRecords = data.byDateRecords && typeof data.byDateRecords === 'object' && !Array.isArray(data.byDateRecords)
      ? data.byDateRecords
      : {};
    const infoRows = Array.isArray(data.infoRows) ? data.infoRows : [];

    const confirmed = await showConfirm('Import this backup? Existing data in this browser will be replaced.');
    if (!confirmed) return;

    if (!saveInventory(inventory) || !saveAllRecords(byDateRecords) || !saveInfoRowsToStorage(infoRows)){
      return;
    }

    ensureInventorySyncedToByDate();
    syncInventoryToInfo();
    refreshAutocompleteLists();
    if (activeView === 'hero') renderDashboard();
    if (activeView === 'inventory') renderInventoryActiveView();
    if (activeView === 'info') renderInfoRows();

    showToast('Backup restored successfully!', 'success');
  } catch (err){
    await showAlert('Could not read the backup file. Make sure it is a valid .json backup.');
  }
});

/* ===== INITIALIZE ON LOAD ===== */
ensureInventorySyncedToByDate();
syncInventoryToInfo();
showHero();
