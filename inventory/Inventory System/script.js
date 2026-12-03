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
  byDate: document.getElementById('byDatePanel'),
  info: document.getElementById('infoPanel')
};

let activeView = 'hero';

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

function navigateTo(view, dateToLoad){
  if (view === 'hero'){
    showHero();
  } else if (view === 'inventory'){
    showPanel('inventory', renderInventory);
  } else if (view === 'byDate'){
    showPanel('byDate', () => {
      if (dateToLoad){
        loadDateIntoForm(dateToLoad);
      } else {
        startFreshByDateForm();
      }
    });
  } else if (view === 'info'){
    showPanel('info', renderInfoRows);
  }
}

homeLogoTrigger.addEventListener('click', () => navigateTo('hero'));
document.getElementById('dashboardNavBtn').addEventListener('click', () => navigateTo('hero'));
document.getElementById('inventoryNavBtn').addEventListener('click', () => navigateTo('inventory'));
document.getElementById('byDateNavBtn').addEventListener('click', () => navigateTo('byDate'));
document.getElementById('infoNavBtn').addEventListener('click', () => navigateTo('info'));

document.getElementById('inventoryPanelClose').addEventListener('click', showHero);
document.getElementById('byDatePanelClose').addEventListener('click', showHero);
document.getElementById('infoPanelClose').addEventListener('click', showHero);

document.getElementById('dashAddEntryBtn').addEventListener('click', () => navigateTo('byDate'));
document.getElementById('dashViewInventoryBtn').addEventListener('click', () => navigateTo('inventory'));
document.getElementById('dashViewInfoBtn').addEventListener('click', () => navigateTo('info'));
document.getElementById('inventoryGoByDateBtn').addEventListener('click', () => navigateTo('byDate'));

/* ===== SIMPLE DASHBOARD SUMMARY (100% REAL DATA) ===== */
const kpiProductsEl = document.getElementById('kpiProducts');
const kpiUnitsEl = document.getElementById('kpiUnits');
const kpiValueEl = document.getElementById('kpiValue');
const dashDatesMetaEl = document.getElementById('dashDatesMeta');
const dashInventoryMetaEl = document.getElementById('dashInventoryMeta');
const dashInfoMetaEl = document.getElementById('dashInfoMeta');

function renderDashboard(){
  const inventory = getInventory();
  const records = getAllRecords();
  const infoRows = getInfoRows();

  const totalUnits = inventory.reduce((sum, item) => sum + parseNum(item.qty), 0);
  const totalValue = inventory.reduce((sum, item) => sum + parseNum(item.total), 0);
  const dateCount = Object.keys(records).length;

  kpiProductsEl.textContent = formatComma(inventory.length, 0);
  kpiUnitsEl.textContent = formatComma(totalUnits, 0);
  kpiValueEl.textContent = formatComma(totalValue, 2);

  dashDatesMetaEl.textContent = `${dateCount} saved date${dateCount === 1 ? '' : 's'}`;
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
      ? 'No inventory items yet. Add entries in "By Date" or import a JSON backup from the menu.'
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
    tdQty.className = 'cell-text qty-col';
    tdQty.textContent = formatComma(qty, 0);

    const tdName = document.createElement('td');
    tdName.className = 'cell-text';
    tdName.textContent = item.name || '';

    const tdCode = document.createElement('td');
    tdCode.className = 'cell-text';
    tdCode.textContent = item.code || '';

    const tdCost = document.createElement('td');
    tdCost.className = 'cell-text cost-col';
    tdCost.textContent = formatComma(cost, 2);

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

inventorySearchInput.addEventListener('input', renderInventory);
inventorySortSelect.addEventListener('change', renderInventory);

inventoryTbody.addEventListener('click', async (e) => {
  if (!e.target.classList.contains('row-remove')) return;

  const tr = e.target.closest('tr');
  const index = Number(tr.dataset.inventoryIndex);
  const inventory = getInventory();
  const targetItem = inventory[index];
  if (!targetItem) return;

  const label = targetItem.name || targetItem.code || 'this item';
  const confirmed = await showConfirm(`Remove "${label}" from Inventory? This cannot be undone.`);
  if (!confirmed) return;

  inventory.splice(index, 1);
  if (!saveInventory(inventory)) return;
  renderInventory();
  showToast('Item removed from Inventory.', 'success');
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

/* ===== INFO PANEL (Description + Picture + Search + Lightbox) ===== */
const infoTbody = document.getElementById('infoTbody');
const addInfoRowBtn = document.getElementById('addInfoRowBtn');
const saveInfoBtn = document.getElementById('saveInfoBtn');
const infoSaveStatus = document.getElementById('infoSaveStatus');
const infoSearchInput = document.getElementById('infoSearchInput');
const infoCountBadge = document.getElementById('infoCountBadge');

function updateInfoCountBadge(){
  const total = infoTbody.querySelectorAll('tr').length;
  infoCountBadge.textContent = `${total} entr${total === 1 ? 'y' : 'ies'}`;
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

  const tr = document.createElement('tr');

  const tdText = document.createElement('td');
  tdText.className = 'info-text-cell';
  const textarea = document.createElement('textarea');
  textarea.className = 'info-text';
  textarea.placeholder = 'Enter item description, part number, or notes...';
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

  tr.append(tdText, tdPic, tdRemove);
  infoTbody.appendChild(tr);
  updateInfoCountBadge();
  return tr;
}

function applyInfoFilter(){
  const q = infoSearchInput.value.trim().toLowerCase();
  infoTbody.querySelectorAll('tr').forEach(tr => {
    const text = tr.querySelector('.info-text').value.toLowerCase();
    tr.style.display = !q || text.includes(q) ? '' : 'none';
  });
}

function renderInfoRows(){
  infoTbody.innerHTML = '';
  infoSearchInput.value = '';
  const rows = getInfoRows();
  if (rows.length){
    rows.forEach(r => createInfoRow(r));
  } else {
    createInfoRow();
  }
  updateInfoCountBadge();
}

infoSearchInput.addEventListener('input', applyInfoFilter);

addInfoRowBtn.addEventListener('click', () => {
  infoSearchInput.value = '';
  applyInfoFilter();
  const tr = createInfoRow();
  tr.querySelector('.info-text').focus();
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
  } catch (err){
    await showAlert('Could not load the selected image.');
  }
});

infoTbody.addEventListener('click', async (e) => {
  const tr = e.target.closest('tr');
  if (!tr) return;

  if (e.target.classList.contains('info-pic-zoom')){
    const img = tr.querySelector('.info-pic-preview');
    const caption = tr.querySelector('.info-text').value.trim();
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
    return;
  }

  if (e.target.classList.contains('row-remove')){
    const hasContent = tr.querySelector('.info-text').value.trim() !== '' ||
      tr.querySelector('.info-pic-preview').style.display !== 'none';

    if (hasContent){
      const confirmed = await showConfirm('Remove this Info row? Click Save Info afterwards to apply.');
      if (!confirmed) return;
    }

    tr.remove();
    if (infoTbody.children.length === 0){
      createInfoRow();
    }
    updateInfoCountBadge();
  }
});

saveInfoBtn.addEventListener('click', async () => {
  const confirmed = await showConfirm('Save these Info entries?');
  if (!confirmed) return;

  const rows = [];
  infoTbody.querySelectorAll('tr').forEach(tr => {
    const text = tr.querySelector('.info-text').value;
    const img = tr.querySelector('.info-pic-preview');
    const pic = img.style.display !== 'none' ? img.src : '';
    if (text.trim() || pic){
      rows.push({ text, pic });
    }
  });

  if (!saveInfoRowsToStorage(rows)) return;

  infoSaveStatus.textContent = 'Saved!';
  infoSaveStatus.classList.add('show');
  setTimeout(() => infoSaveStatus.classList.remove('show'), 1800);
  showToast('Info entries saved!', 'success');
});

/* ===== BY DATE PANEL ===== */
const byDateInput = document.getElementById('byDateInput');
const byDateTodayBtn = document.getElementById('byDateTodayBtn');
const byDateModeBadge = document.getElementById('byDateModeBadge');
const deleteDateBtn = document.getElementById('deleteDateBtn');
const byDateTbody = document.getElementById('byDateTbody');
const addRowBtn = document.getElementById('addRowBtn');
const clearByDateBtn = document.getElementById('clearByDateBtn');
const saveByDateBtn = document.getElementById('saveByDateBtn');
const saveStatus = document.getElementById('saveStatus');
const grandTotalEl = document.getElementById('grandTotal');
const dateSearchInput = document.getElementById('dateSearchInput');
const dateSearchResults = document.getElementById('dateSearchResults');
const dateSearchWrap = document.querySelector('.date-search-wrap');
const recentDateChips = document.getElementById('recentDateChips');
const itemNameSuggestions = document.getElementById('itemNameSuggestions');
const itemCodeSuggestions = document.getElementById('itemCodeSuggestions');

let loadedRowsForCurrentDate = [];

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

function renderRecentDateChips(){
  const records = getAllRecords();
  const dates = Object.keys(records).sort().reverse().slice(0, 6);
  const current = byDateInput.value;

  recentDateChips.innerHTML = '';
  if (dates.length === 0) return;

  const lbl = document.createElement('span');
  lbl.className = 'recent-chips-label';
  lbl.textContent = 'Recent:';
  recentDateChips.appendChild(lbl);

  dates.forEach(d => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `date-chip${d === current ? ' active' : ''}`;
    chip.textContent = d;
    chip.addEventListener('click', () => loadDateIntoForm(d));
    recentDateChips.appendChild(chip);
  });
}

function updateByDateStatusUI(date){
  const records = getAllRecords();
  const saved = records[date];
  if (Array.isArray(saved) && saved.length){
    byDateModeBadge.textContent = `Saved Record · ${saved.length} row${saved.length === 1 ? '' : 's'}`;
    byDateModeBadge.className = 'status-pill status-pill-saved';
    deleteDateBtn.hidden = false;
  } else {
    byDateModeBadge.textContent = 'New Entry';
    byDateModeBadge.className = 'status-pill status-pill-new';
    deleteDateBtn.hidden = true;
  }
  renderRecentDateChips();
}

function createRow(data){
  data = data || { quantity:'', name:'', code:'', cost:'' };
  const tr = document.createElement('tr');

  const tdNo = document.createElement('td');
  tdNo.className = 'row-no';

  const tdQty = document.createElement('td');
  const inpQty = document.createElement('input');
  inpQty.type = 'text';
  inpQty.inputMode = 'decimal';
  inpQty.className = 'qty';
  inpQty.placeholder = '0';
  inpQty.setAttribute('aria-label', 'Quantity');
  inpQty.value = data.quantity !== '' && data.quantity !== undefined ? formatComma(parseNum(data.quantity), 0) : '';
  tdQty.appendChild(inpQty);

  const tdName = document.createElement('td');
  const inpName = document.createElement('input');
  inpName.type = 'text';
  inpName.className = 'name';
  inpName.placeholder = 'Item name';
  inpName.setAttribute('list', 'itemNameSuggestions');
  inpName.setAttribute('aria-label', 'Item name');
  inpName.value = data.name || '';
  tdName.appendChild(inpName);

  const tdCode = document.createElement('td');
  const inpCode = document.createElement('input');
  inpCode.type = 'text';
  inpCode.className = 'code';
  inpCode.placeholder = 'Code';
  inpCode.setAttribute('list', 'itemCodeSuggestions');
  inpCode.setAttribute('aria-label', 'Name code');
  inpCode.value = data.code || '';
  tdCode.appendChild(inpCode);

  const tdCost = document.createElement('td');
  const inpCost = document.createElement('input');
  inpCost.type = 'text';
  inpCost.inputMode = 'decimal';
  inpCost.className = 'cost';
  inpCost.placeholder = '0.00';
  inpCost.setAttribute('aria-label', 'Unit cost');
  inpCost.value = data.cost !== '' && data.cost !== undefined ? formatComma(parseNum(data.cost), 2) : '';
  tdCost.appendChild(inpCost);

  const tdTotal = document.createElement('td');
  const inpTotal = document.createElement('input');
  inpTotal.type = 'text';
  inpTotal.className = 'total';
  inpTotal.value = '0.00';
  inpTotal.readOnly = true;
  inpTotal.setAttribute('aria-label', 'Row total');
  tdTotal.appendChild(inpTotal);

  const tdRemove = document.createElement('td');
  const btnRemove = document.createElement('button');
  btnRemove.type = 'button';
  btnRemove.className = 'row-remove';
  btnRemove.title = 'Remove row';
  btnRemove.setAttribute('aria-label', 'Remove row');
  btnRemove.textContent = '×';
  tdRemove.appendChild(btnRemove);

  tr.append(tdNo, tdQty, tdName, tdCode, tdCost, tdTotal, tdRemove);
  byDateTbody.appendChild(tr);
  updateRowTotal(tr);
  renumberByDateRows();
  return tr;
}

function renumberByDateRows(){
  byDateTbody.querySelectorAll('tr').forEach((tr, i) => {
    tr.querySelector('.row-no').textContent = String(i + 1);
  });
}

function updateRowTotal(tr){
  const qty = parseNum(tr.querySelector('.qty').value);
  const cost = parseNum(tr.querySelector('.cost').value);
  tr.querySelector('.total').value = formatComma(qty * cost, 2);
  updateGrandTotals();
}

function updateGrandTotals(){
  let totalSum = 0;
  byDateTbody.querySelectorAll('tr').forEach(tr => {
    totalSum += parseNum(tr.querySelector('.total').value);
  });
  grandTotalEl.textContent = formatComma(totalSum, 2);
}

// Auto-fill matching code/cost when picking a known item name (or vice versa)
function tryAutofillRowFromInventory(tr, changedField){
  const nameInp = tr.querySelector('.name');
  const codeInp = tr.querySelector('.code');
  const costInp = tr.querySelector('.cost');
  const inventory = getInventory();
  if (!inventory.length) return;

  let match = null;
  if (changedField === 'name'){
    const val = nameInp.value.trim().toLowerCase();
    if (!val) return;
    match = inventory.find(i => String(i.name || '').trim().toLowerCase() === val);
    if (match){
      if (!codeInp.value.trim() && match.code) codeInp.value = match.code;
      if (!costInp.value.trim() && parseNum(match.cost) > 0){
        costInp.value = formatComma(parseNum(match.cost), 2);
        updateRowTotal(tr);
      }
    }
  } else if (changedField === 'code'){
    const val = codeInp.value.trim().toLowerCase();
    if (!val) return;
    match = inventory.find(i => String(i.code || '').trim().toLowerCase() === val);
    if (match){
      if (!nameInp.value.trim() && match.name) nameInp.value = match.name;
      if (!costInp.value.trim() && parseNum(match.cost) > 0){
        costInp.value = formatComma(parseNum(match.cost), 2);
        updateRowTotal(tr);
      }
    }
  }
}

byDateTbody.addEventListener('input', (e) => {
  const tr = e.target.closest('tr');
  if (!tr) return;
  if (e.target.classList.contains('qty') || e.target.classList.contains('cost')){
    updateRowTotal(tr);
  } else if (e.target.classList.contains('name')){
    tryAutofillRowFromInventory(tr, 'name');
  } else if (e.target.classList.contains('code')){
    tryAutofillRowFromInventory(tr, 'code');
  }
});

byDateTbody.addEventListener('focusout', (e) => {
  if (e.target.classList.contains('qty')){
    e.target.value = e.target.value.trim() === '' ? '' : formatComma(parseNum(e.target.value), 0);
  }
  if (e.target.classList.contains('cost')){
    e.target.value = e.target.value.trim() === '' ? '' : formatComma(parseNum(e.target.value), 2);
  }
});

byDateTbody.addEventListener('click', (e) => {
  if (e.target.classList.contains('row-remove')){
    e.target.closest('tr').remove();
    if (byDateTbody.children.length === 0){
      createRow();
    } else {
      updateGrandTotals();
      renumberByDateRows();
    }
  }
});

addRowBtn.addEventListener('click', () => {
  const tr = createRow();
  tr.querySelector('.qty').focus();
});

function startFreshByDateForm(){
  const today = getLocalDateString();
  dateSearchInput.value = '';
  dateSearchResults.classList.remove('show');
  refreshAutocompleteLists();
  loadDateIntoForm(today, { defaultRowCount: 5 });
}

function collectByDateRows(){
  const rows = [];
  byDateTbody.querySelectorAll('tr').forEach(tr => {
    const quantity = tr.querySelector('.qty').value;
    const name = tr.querySelector('.name').value;
    const code = tr.querySelector('.code').value;
    const cost = tr.querySelector('.cost').value;
    if (name.trim() || code.trim() || parseNum(quantity) !== 0 || parseNum(cost) !== 0){
      rows.push({ quantity, name, code, cost });
    }
  });
  return rows;
}

function loadDateIntoForm(date, options){
  const opts = options || {};
  const defaultRowCount = opts.defaultRowCount || 1;
  const records = getAllRecords();
  const rows = records[date];

  byDateInput.value = date;
  byDateTbody.innerHTML = '';

  if (Array.isArray(rows) && rows.length){
    rows.forEach(r => createRow(r));
    loadedRowsForCurrentDate = rows.map(r => ({ ...r }));
  } else {
    for (let i = 0; i < defaultRowCount; i++){
      createRow();
    }
    loadedRowsForCurrentDate = [];
  }
  updateGrandTotals();
  updateByDateStatusUI(date);
}

byDateInput.addEventListener('change', () => {
  const selected = byDateInput.value;
  if (!selected) return;
  const records = getAllRecords();
  if (Array.isArray(records[selected]) && records[selected].length){
    loadDateIntoForm(selected);
  } else {
    loadedRowsForCurrentDate = [];
    updateByDateStatusUI(selected);
  }
});

byDateTodayBtn.addEventListener('click', () => {
  loadDateIntoForm(getLocalDateString(), { defaultRowCount: 5 });
});

clearByDateBtn.addEventListener('click', async () => {
  const currentRows = collectByDateRows();
  if (currentRows.length){
    const ok = await showConfirm('Clear the rows currently on screen? (Your saved Inventory will not change until you click Save.)');
    if (!ok) return;
  }
  byDateTbody.innerHTML = '';
  for (let i = 0; i < 5; i++){
    createRow();
  }
  updateGrandTotals();
});

deleteDateBtn.addEventListener('click', async () => {
  const date = byDateInput.value.trim();
  if (!date) return;
  const records = getAllRecords();
  if (!Array.isArray(records[date])) return;

  const ok = await showConfirm(`Delete the saved record for ${date} and subtract its items from Inventory?`);
  if (!ok) return;

  const previousRows = records[date];
  let nextInventory = getInventory().map(item => ({ ...item }));
  nextInventory = subtractFromInventoryList(nextInventory, previousRows);
  delete records[date];

  if (!saveInventory(nextInventory) || !saveAllRecords(records)) return;
  refreshAutocompleteLists();
  loadDateIntoForm(date, { defaultRowCount: 5 });
  showToast(`Deleted saved record for ${date}.`, 'success');
});

/* ===== DATE SEARCH ===== */
function renderDateSearchDropdown(query){
  const records = getAllRecords();
  const dates = Object.keys(records).sort().reverse();
  const q = query.trim().toLowerCase();

  dateSearchResults.innerHTML = '';
  const matches = q ? dates.filter(d => d.toLowerCase().includes(q)) : dates;

  if (matches.length === 0){
    const empty = document.createElement('div');
    empty.className = 'date-search-empty';
    empty.textContent = dates.length === 0 ? 'No saved dates yet.' : 'No saved dates match.';
    dateSearchResults.appendChild(empty);
  } else {
    matches.forEach(d => {
      const rows = Array.isArray(records[d]) ? records[d] : [];
      const btn = document.createElement('button');
      btn.type = 'button';

      const dateSpan = document.createElement('span');
      dateSpan.textContent = d;

      const countSpan = document.createElement('span');
      countSpan.textContent = `${rows.length} item${rows.length === 1 ? '' : 's'}`;
      countSpan.style.color = 'var(--muted)';

      btn.append(dateSpan, countSpan);
      btn.addEventListener('click', () => {
        dateSearchInput.value = d;
        dateSearchResults.classList.remove('show');
        loadDateIntoForm(d);
      });
      dateSearchResults.appendChild(btn);
    });
  }

  dateSearchResults.classList.add('show');
}

dateSearchInput.addEventListener('input', () => {
  renderDateSearchDropdown(dateSearchInput.value);
});

dateSearchInput.addEventListener('focus', () => {
  renderDateSearchDropdown(dateSearchInput.value);
});

document.addEventListener('click', (e) => {
  if (dateSearchWrap && !dateSearchWrap.contains(e.target)){
    dateSearchResults.classList.remove('show');
  }
});

saveByDateBtn.addEventListener('click', async () => {
  const date = byDateInput.value.trim();
  if (!date){
    await showAlert('Please select a valid date before saving.');
    return;
  }

  const rows = collectByDateRows();
  const records = getAllRecords();
  const hasExisting = Array.isArray(records[date]) && records[date].length > 0;

  if (rows.length === 0 && !hasExisting){
    await showAlert('Please enter at least one item row before saving.');
    return;
  }

  const promptMsg = rows.length === 0 && hasExisting
    ? `All rows are blank. Remove the saved record for ${date} and update Inventory?`
    : 'Save this data? This will update the Inventory.';

  const confirmed = await showConfirm(promptMsg);
  if (!confirmed) return;

  const previousRows = loadedRowsForCurrentDate.length
    ? loadedRowsForCurrentDate
    : (Array.isArray(records[date]) ? records[date] : []);

  let nextInventory = getInventory().map(item => ({ ...item }));
  if (previousRows.length){
    nextInventory = subtractFromInventoryList(nextInventory, previousRows);
  }
  mergeIntoInventoryList(nextInventory, rows);

  if (rows.length){
    records[date] = rows;
  } else {
    delete records[date];
  }

  if (!saveInventory(nextInventory) || !saveAllRecords(records)) return;

  saveStatus.textContent = 'Saved!';
  saveStatus.classList.add('show');
  setTimeout(() => saveStatus.classList.remove('show'), 1800);

  refreshAutocompleteLists();
  loadDateIntoForm(date, { defaultRowCount: 5 });
  showToast(`Saved ${date} & updated Inventory!`, 'success');
});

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

    refreshAutocompleteLists();
    if (activeView === 'hero') renderDashboard();
    if (activeView === 'inventory') renderInventory();
    if (activeView === 'byDate') startFreshByDateForm();
    if (activeView === 'info') renderInfoRows();

    showToast('Backup restored successfully!', 'success');
  } catch (err){
    await showAlert('Could not read the backup file. Make sure it is a valid .json backup.');
  }
});

/* ===== INITIALIZE ON LOAD ===== */
showHero();
