function response_(fn) {
  const requestId = Utilities.getUuid();
  if (!PIN_OK_) return { ok: false, error: { code: 'PIN', message: 'Masukkan PIN.' }, meta: { requestId: requestId } };
  try { return { ok: true, data: fn(), meta: { requestId: requestId } }; }
  catch (err) {
    console.error('Request ' + requestId + ': ' + (err && err.stack ? err.stack : err));
    return { ok: false, error: { code: 'REQUEST_FAILED', message: err && err.message ? err.message : 'Terjadi kesalahan.' }, meta: { requestId: requestId } };
  }
}
function apiHealthCheck() { return response_(() => { const v = validateDatabase_(); if (!v.ok) throw new Error(v.problems.join('\n')); return { app: WP.APP_NAME, database: 'connected', spreadsheet: SpreadsheetApp.getActiveSpreadsheet().getName(), checkedAt: new Date().toISOString() }; }); }
function apiGetBootstrap() {
  return response_(() => {
    const v = validateDatabase_();
    if (!v.ok) throw new Error(v.problems.join('\n'));
    // PERBAIKAN: sebelumnya daftar enum (jenis transaksi, akun, kategori, dst) tidak dikirim ke
    // frontend sama sekali. Tanpa ini frontend terpaksa punya salinan sendiri dari WP.ENUMS yang
    // bisa diam-diam tidak sinkron kalau Config.gs diubah. budgetItemEvents sengaja dipisah dari
    // enums.event karena item budget hanya valid untuk Lamaran/Nikah 1 Lokasi, bukan 'Umum'
    // (lihat itemSheetForEvent_ di BudgetService.gs).
    return {
      appName: WP.APP_NAME,
      timezone: WP.TIMEZONE,
      enums: WP.ENUMS,
      budgetItemEvents: ['Lamaran', 'Nikah 1 Lokasi'],
      archiveReady: archiveReady_(),
      schema: { method: txMethodReady_(), stage: { 'Lamaran': itemStageReady_(WP.SHEETS.LAMARAN), 'Nikah 1 Lokasi': itemStageReady_(WP.SHEETS.NIKAH) } },
      dashboard: getDashboardData_(),
      budgetItems: getBudgetItems_(),
      transactions: getTransactions_({ limit: 300 }),
      plannings: getPlannings_({ limit: 200 })
    };
  });
}
function apiGetDashboard() { return response_(() => getDashboardData_()); }
function apiGetBudgetItems() { return response_(() => getBudgetItems_()); }
function apiCreateBudgetItem(payload) { return response_(() => createBudgetItem_(payload || {})); }
function apiUpdateBudgetItem(payload) { return response_(() => updateBudgetItem_(payload || {})); }
function apiGetTransactions(options) { return response_(() => getTransactions_(options || {})); }
function apiCreateTransaction(payload) { return response_(() => createTransaction_(payload || {})); }
function apiUpdateTransaction(payload) { return response_(() => updateTransaction_(payload || {})); }
function apiGetPlannings(options) { return response_(() => getPlannings_(options || {})); }
function apiCreatePlanning(payload) { return response_(() => createPlanning_(payload || {})); }
function apiUpdatePlanning(payload) { return response_(() => updatePlanning_(payload || {})); }
function apiGetReports() { return response_(() => getReports_()); }
function apiArchiveTransaction(payload) { return response_(() => archiveTransaction_(payload || {})); }
function apiRestoreTransaction(payload) { return response_(() => restoreTransaction_(payload || {})); }
function apiDeleteBudgetItem(payload) { return response_(() => deleteBudgetItem_(payload || {})); }
function apiDeletePlanning(payload) { return response_(() => deletePlanning_(payload || {})); }
function apiCopyBudgetItem(payload) { return response_(() => copyBudgetItem_(payload || {})); }
function apiMoveBudgetItem(payload) { return response_(() => moveBudgetItem_(payload || {})); }
