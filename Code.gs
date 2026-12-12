function doGet() {
  return HtmlService.createTemplateFromFile('Index').evaluate()
    .setTitle(WP.APP_NAME)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL); // boleh dibuka di bingkai aplikasi
}
function include(filename) { return HtmlService.createHtmlOutputFromFile(filename).getContent(); }
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Wedding Planner')
    .addItem('Atur PIN aplikasi', 'menuSetPin')
    .addItem('Periksa koneksi database', 'menuCheckDatabase')
    .addItem('Buat backup spreadsheet', 'menuCreateBackup')
    .addItem('Lihat rencana perubahan database', 'menuPlanMigration')
    .addItem('Terapkan perubahan database', 'menuApplyMigration')
    .addToUi();
}
function menuCheckDatabase() {
  SpreadsheetApp.getUi(); // hanya bisa jalan dari dalam spreadsheet
  PIN_OK_ = true;
  const result = apiHealthCheck();
  SpreadsheetApp.getUi().alert(result.ok ? 'Database siap. Semua sheet inti ditemukan.' : result.error.message);
}
function menuCreateBackup() {
  SpreadsheetApp.getUi();
  const file = DriveApp.getFileById(SpreadsheetApp.getActiveSpreadsheet().getId());
  const copy = file.makeCopy(file.getName() + ' - BACKUP ' + Utilities.formatDate(new Date(), WP.TIMEZONE, 'yyyyMMdd-HHmm'));
  SpreadsheetApp.getUi().alert('Backup berhasil dibuat di Google Drive:\n' + copy.getName());
}

function menuPlanMigration() {
  const lines = migrationPlan_().map(x => (x.state === 'ok' ? '✔ ' : x.state === 'add' ? '+ ' : '✖ ') + x.sheet + ' kolom ' + String.fromCharCode(64 + x.col) + ' "' + x.header + '"' + (x.reason ? ' — ' + x.reason : ''));
  SpreadsheetApp.getUi().alert('✔ sudah ada · + akan ditambahkan · ✖ bentrok\n\n' + lines.join('\n'));
}
function menuApplyMigration() {
  const ui = SpreadsheetApp.getUi();
  if (ui.alert('Terapkan perubahan database', 'Backup dibuat otomatis lebih dulu. Hanya MENAMBAH kolom di kanan data; tidak ada kolom yang disisipkan, dihapus, atau digeser. Lanjutkan?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  try { const r = applyMigrations_(); ui.alert(r.added.length ? 'Selesai. Ditambahkan: ' + r.added.join(', ') + '\nBackup: ' + r.backup : 'Tidak ada yang perlu diubah.'); }
  catch (e) { ui.alert('Gagal: ' + e.message); }
}

/* ---------- Kunci PIN: semua data hanya bisa diakses lewat apiCall ---------- */
var PIN_OK_ = false;
function menuSetPin() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('Atur PIN aplikasi', 'Minimal 6 karakter. Jangan pakai tanggal lahir.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const pin = r.getResponseText().trim();
  if (pin.length < 6) { ui.alert('PIN terlalu pendek. Belum disimpan.'); return; }
  PropertiesService.getScriptProperties().setProperty('APP_PIN', pin);
  CacheService.getScriptCache().remove('pinFails');
  ui.alert('PIN tersimpan.');
}
function apiCall(pin, name, arg) {
  const deny = (code, message) => ({ ok: false, error: { code: code, message: message } });
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('pinFails')) || 0;
  if (fails >= 5) return deny('LOCKED', 'Terlalu banyak PIN salah. Coba lagi 10 menit lagi.');
  const saved = PropertiesService.getScriptProperties().getProperty('APP_PIN');
  if (!saved) return deny('LOCKED', 'PIN belum diatur. Buka spreadsheet, menu Wedding Planner, Atur PIN aplikasi.');
  if (String(pin || '') !== saved) {
    if (pin) cache.put('pinFails', String(fails + 1), 600);
    return deny('PIN', pin ? 'PIN salah.' : 'Masukkan PIN.');
  }
  if (!/^api[A-Za-z]+$/.test(name) || name === 'apiCall' || typeof globalThis[name] !== 'function') return deny('BAD', 'Perintah tidak dikenal.');
  PIN_OK_ = true;
  return globalThis[name](arg);
}
