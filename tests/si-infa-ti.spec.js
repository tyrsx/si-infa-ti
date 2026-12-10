const { test, expect } = require('@playwright/test');

// Sesuaikan kredensial uji coba jika menggunakan nilai lain di lingkungan lokal
const ADMIN_USER = process.env.E2E_ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.E2E_ADMIN_PASS || 'admin123';
const STAFF_USER = process.env.E2E_STAFF_USER || 'user';
const STAFF_PASS = process.env.E2E_STAFF_PASS || 'user123';

async function loginAs(page, username, password) {
  await page.goto('/login');
  await page.locator('input[name="username"]').fill(username);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole('button', { name: /login/i }).click();
  await page.waitForURL(/\/dashboard/);
}

async function selectOptionByRegex(selectLocator, regex) {
  const options = selectLocator.locator('option');
  const count = await options.count();
  for (let i = 0; i < count; i += 1) {
    const opt = options.nth(i);
    const text = (await opt.textContent()) || '';
    if (regex.test(text)) {
      const value = await opt.getAttribute('value');
      if (value !== null) {
        await selectLocator.selectOption(value);
        return;
      }
    }
  }
  throw new Error(`Opsi select yang cocok dengan ${regex} tidak ditemukan.`);
}

test.describe('SI-INFA TI End-to-End Test Suite', () => {
  test('1. Autentikasi gagal, login admin & user, serta modal konfirmasi Logout (Tidak & Ya)', async ({ page }) => {
    // Login gagal
    await page.goto('/login');
    await page.locator('input[name="username"]').fill(ADMIN_USER);
    await page.locator('input[name="password"]').fill('password-salah-e2e');
    await page.getByRole('button', { name: /login/i }).click();
    await expect(page).toHaveURL(/\/login/);

    // Login berhasil sebagai Admin
    await loginAs(page, ADMIN_USER, ADMIN_PASS);
    await expect(page.getByText(/halo,\s*admin/i)).toBeVisible();

    // Buka modal Logout lalu klik "Tidak" -> sesi tetap aktif
    await page.getByRole('button', { name: /logout/i }).first().click();
    const logoutModal = page.locator('#logoutConfirmModal');
    await expect(logoutModal).toBeVisible();
    await logoutModal.getByRole('button', { name: /^tidak$/i }).click();
    await expect(logoutModal).toBeHidden();
    await expect(page).toHaveURL(/\/dashboard/);

    // Buka modal Logout lagi lalu klik "Ya, Logout" -> kembali ke /login
    await page.getByRole('button', { name: /logout/i }).first().click();
    await expect(logoutModal).toBeVisible();
    await logoutModal.getByRole('button', { name: /ya,\s*logout/i }).click();
    await page.waitForURL(/\/login/);

    // Login berhasil sebagai User
    await loginAs(page, STAFF_USER, STAFF_PASS);
    await expect(page.getByText(/halo,\s*user/i)).toBeVisible();
  });

  test('2. Pembatasan hak akses (RBAC) untuk peran User', async ({ page }) => {
    await loginAs(page, STAFF_USER, STAFF_PASS);

    for (const path of ['/locations', '/assets', '/maintenances']) {
      await page.goto(path);
      await expect(page.locator('.btn-action-edit')).toHaveCount(0);
      await expect(page.locator('.btn-action-delete')).toHaveCount(0);
    }

    for (const createPath of ['/locations/create', '/assets/create', '/maintenances/create']) {
      const response = await page.goto(createPath);
      expect(response && response.status()).toBe(403);
    }
  });

  test('3. CRUD Lokasi, Aset, Duplikat, Transaksi Pemeliharaan & Hapus via Modal (Admin)', async ({ page }) => {       
    const suffix = Date.now().toString().slice(-5);
    const locCode = `E2E-L${suffix}`;
    const locName = `Ruang Uji E2E ${suffix}`;
    const assetCode = `E2E-PC-${suffix}`;
    const assetName = `PC Uji E2E ${suffix}`;

    await loginAs(page, ADMIN_USER, ADMIN_PASS);

    // Tambah Lokasi
    await page.goto('/locations/create');
    await page.locator('input[name="location_code"]').fill(locCode);
    await page.locator('input[name="location_name"]').fill(locName);
    const buildingInput = page.locator('input[name="building"]');
    if (await buildingInput.count()) {
      await buildingInput.fill('Gedung FTI Uji E2E');
    }
    const picInput = page.locator('input[name="pic_name"]');
    if (await picInput.count()) {
      await picInput.fill('Admin E2E');
    }
    await page.locator('button[type="submit"]').first().click();
    await page.waitForURL(/\/locations$/);
    await expect(page.locator('#flashAlert')).toBeVisible();

    // Tambah Aset baru (kondisi Baik)
    await page.goto('/assets/create');
    await page.locator('input[name="asset_code"]').fill(assetCode);
    await page.locator('input[name="asset_name"], input[name="name"]').first().fill(assetName);
    const categorySelect = page.locator('select[name="category"]');
    if (await categorySelect.count()) {
      await categorySelect.selectOption({ index: 1 });
    }
    const locationSelect = page.locator('select[name="location_id"]');
    if (await locationSelect.count()) {
      await selectOptionByRegex(locationSelect, new RegExp(locName, 'i'));
    }
    const statusSelect = page.locator('select[name="condition_status"], select[name="status"]');
    if (await statusSelect.count()) {
      await statusSelect.selectOption('Baik');
    }
    await page.locator('button[type="submit"]').first().click();
    await page.waitForURL(/\/assets/);
    await expect(page.locator('#flashAlert')).toBeVisible();
    await expect(page.locator('table').getByText(assetCode, { exact: true })).toBeVisible();

    // Coba input kode aset duplikat -> harus gagal / tetap di form dengan pesan error
    await page.goto('/assets/create');
    await page.locator('input[name="asset_code"]').fill(assetCode);
    await page.locator('input[name="asset_name"], input[name="name"]').first().fill(`${assetName} Duplikat`);
    if (await categorySelect.count()) {
      await categorySelect.selectOption({ index: 1 });
    }
    if (await locationSelect.count()) {
      await selectOptionByRegex(locationSelect, new RegExp(locName, 'i'));
    }
    if (await statusSelect.count()) {
      await statusSelect.selectOption('Baik');
    }
    await page.locator('button[type="submit"]').first().click();
    await expect(page.locator('body')).toContainText(/sudah terdaftar|duplikat|unik|gagal/i);

    // Catat Log Pemeliharaan berstatus "Proses" -> aset otomatis menjadi "Pemeliharaan"
    await page.goto('/maintenances/create');
    const assetSelect = page.locator('select[name="asset_id"]');
    await selectOptionByRegex(assetSelect, new RegExp(assetCode, 'i'));
    const issueField = page.locator('textarea[name="issue_description"], input[name="issue_description"], textarea[name="complaint"], input[name="complaint"]').first();
    await issueField.fill(`Keluhan uji otomatis ${suffix}`);
    const maintStatusSelect = page.locator('select[name="status"]');
    if (await maintStatusSelect.count()) {
      await maintStatusSelect.selectOption('Proses');
    }
    await page.locator('button[type="submit"]').first().click();
    await page.waitForURL(/\/maintenances/);
    await expect(page.locator('#flashAlert')).toBeVisible();

    await page.goto('/assets');
    const assetRow = page.locator('tr', { hasText: assetCode });
    await expect(assetRow).toContainText(/pemeliharaan/i);

    // Ubah Log Pemeliharaan menjadi "Selesai" -> kondisi aset kembali "Baik"
    await page.goto('/maintenances');
    const maintRow = page.locator('tr', { hasText: assetCode }).first();
    await maintRow.locator('.btn-action-edit').click();
    await page.locator('select[name="status"]').selectOption('Selesai');
    await page.locator('button[type="submit"]').first().click();
    await page.waitForURL(/\/maintenances/);
    await expect(page.locator('#flashAlert')).toBeVisible();

    await page.goto('/assets');
    await expect(page.locator('tr', { hasText: assetCode })).toContainText(/baik/i);

    // Hapus Log Pemeliharaan via modal (uji "Tidak" dulu, lalu "Ya, Hapus")
    await page.goto('/maintenances');
    const targetMaintRow = page.locator('tr', { hasText: assetCode }).first();
    await targetMaintRow.locator('.btn-action-delete').click();
    const deleteModal = page.locator('#deleteConfirmModal');
    await expect(deleteModal).toBeVisible();
    await deleteModal.getByRole('button', { name: /^tidak$/i }).click();
    await expect(deleteModal).toBeHidden();

    await targetMaintRow.locator('.btn-action-delete').click();
    await expect(deleteModal).toBeVisible();
    await deleteModal.getByRole('button', { name: /ya,\s*hapus/i }).click();
    await page.waitForURL(/\/maintenances/);
    await expect(page.locator('#flashAlert')).toBeVisible();

    // Hapus Aset uji coba via modal
    await page.goto('/assets');
    await page.locator('tr', { hasText: assetCode }).locator('.btn-action-delete').click();
    await expect(deleteModal).toBeVisible();
    await deleteModal.getByRole('button', { name: /ya,\s*hapus/i }).click();
    await page.waitForURL(/\/assets/);
    await expect(page.getByText(assetCode)).toHaveCount(0);

    // Hapus Lokasi uji coba via modal
    await page.goto('/locations');
    await page.locator('tr', { hasText: locName }).locator('.btn-action-delete').click();
    await expect(deleteModal).toBeVisible();
    await deleteModal.getByRole('button', { name: /ya,\s*hapus/i }).click();
    await page.waitForURL(/\/locations/);
    await expect(page.getByText(locName)).toHaveCount(0);
  
  });

  test('4. Rute tidak dikenal menampilkan halaman 404', async ({ page }) => {
    await loginAs(page, ADMIN_USER, ADMIN_PASS);
    const response = await page.goto('/rute-tidak-ditemukan-e2e');
    expect(response && response.status()).toBe(404);
    await expect(page.locator('body')).toContainText(/404|tidak ditemukan/i);
  });
});