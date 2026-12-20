const { app, request, connectTestDB, disconnectTestDB, createAdmin, createUser, createItem, auth, futureDate } = require('./helpers');
const Item = require('../src/model/Item');
const Category = require('../src/model/Category');

let admin, user, other;

beforeAll(async () => {
  await connectTestDB();
  admin = await createAdmin();
  user = await createUser('peminjam@mail.com');
  other = await createUser('lain@mail.com');
});
afterAll(disconnectTestDB);

const borrow = (token, body) => request(app).post('/api/loans').set(auth(token)).send(body);
const setStatus = (id, body, token = admin.token) =>
  request(app).patch(`/api/loans/${id}/status`).set(auth(token)).send(body);
const stockOf = async (id) => (await Item.findById(id)).stock;

describe('Pengajuan peminjaman', () => {
  test('berhasil -> 201, status pending, snapshot tersimpan, stok BELUM berkurang', async () => {
    const item = await createItem({ name: 'Proyektor', stock: 5 });
    const res = await borrow(user.token, { item: item.id, quantity: 2, dueDate: futureDate() });
    expect(res.status).toBe(201);
    expect(res.body.data.loan.status).toBe('pending');
    expect(res.body.data.loan.itemSnapshot).toEqual({ name: 'Proyektor', categoryName: 'Kategori Test' });
    expect(await stockOf(item.id)).toBe(5);
  });

  test('GAGAL: stok habis / tidak cukup -> 409', async () => {
    const empty = await createItem({ name: 'Barang Habis', stock: 0 });
    const res = await borrow(user.token, { item: empty.id, quantity: 1, dueDate: futureDate() });
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/Stok tidak mencukupi/);

    const few = await createItem({ name: 'Barang Sedikit', stock: 2 });
    expect((await borrow(user.token, { item: few.id, quantity: 3, dueDate: futureDate() })).status).toBe(409);
  });

  test('GAGAL: barang tidak ada -> 404', async () => {
    const res = await borrow(user.token, { item: '685d7c91f2a1b123456789ab', quantity: 1, dueDate: futureDate() });
    expect(res.status).toBe(404);
  });

  test('GAGAL: validasi input -> 400 (jumlah 0, tanggal lampau, id salah)', async () => {
    const item = await createItem({ name: 'Validasi', stock: 5 });
    expect((await borrow(user.token, { item: item.id, quantity: 0, dueDate: futureDate() })).status).toBe(400);
    expect((await borrow(user.token, { item: item.id, quantity: 1, dueDate: '2020-01-01' })).status).toBe(400);
    expect((await borrow(user.token, { item: 'abc', quantity: 1, dueDate: futureDate() })).status).toBe(400);
  });

  test('GAGAL: tanpa login -> 401, admin mengajukan -> 403', async () => {
    const item = await createItem({ name: 'Akses', stock: 5 });
    const body = { item: item.id, quantity: 1, dueDate: futureDate() };
    expect((await request(app).post('/api/loans').send(body)).status).toBe(401);
    expect((await borrow(admin.token, body)).status).toBe(403);
  });
});

describe('Verifikasi admin & alur status', () => {
  test('approved mengurangi stok; snapshot tidak berubah walau nama barang diubah', async () => {
    const item = await createItem({ name: 'Laptop', stock: 4 });
    const loan = (await borrow(user.token, { item: item.id, quantity: 3, dueDate: futureDate() })).body.data.loan;

    const res = await setStatus(loan._id, { status: 'approved' });
    expect(res.status).toBe(200);
    expect(res.body.data.loan.status).toBe('approved');
    expect(await stockOf(item.id)).toBe(1);

    await request(app).put(`/api/items/${item.id}`).set(auth(admin.token)).send({ name: 'Laptop Baru' });
    const detail = await request(app).get(`/api/loans/my/${loan._id}`).set(auth(user.token));
    expect(detail.body.data.loan.itemSnapshot.name).toBe('Laptop');
  });

  test('approved GAGAL jika stok sudah tidak cukup (stok tidak jadi negatif)', async () => {
    const item = await createItem({ name: 'Kamera', stock: 2 });
    const a = (await borrow(user.token, { item: item.id, quantity: 2, dueDate: futureDate() })).body.data.loan;
    const b = (await borrow(other.token, { item: item.id, quantity: 2, dueDate: futureDate() })).body.data.loan;

    expect((await setStatus(a._id, { status: 'approved' })).status).toBe(200);
    const second = await setStatus(b._id, { status: 'approved' });
    expect(second.status).toBe(409);
    expect(await stockOf(item.id)).toBe(0);

    const check = await request(app).get(`/api/loans/${b._id}`).set(auth(admin.token));
    expect(check.body.data.loan.status).toBe('pending');
  });

  test('rejected: stok tidak berubah, alasan wajib', async () => {
    const item = await createItem({ name: 'Speaker', stock: 5 });
    const loan = (await borrow(user.token, { item: item.id, quantity: 2, dueDate: futureDate() })).body.data.loan;

    expect((await setStatus(loan._id, { status: 'rejected' })).status).toBe(400);
    const res = await setStatus(loan._id, { status: 'rejected', rejectionReason: 'Sedang dipakai' });
    expect(res.status).toBe(200);
    expect(res.body.data.loan.status).toBe('rejected');
    expect(await stockOf(item.id)).toBe(5);
  });

  test('transisi tidak valid -> 409 (pending->borrowed, pending->returned, rejected->approved)', async () => {
    const item = await createItem({ name: 'Mic', stock: 5 });
    const loan = (await borrow(user.token, { item: item.id, quantity: 1, dueDate: futureDate() })).body.data.loan;
    expect((await setStatus(loan._id, { status: 'borrowed' })).status).toBe(409);
    expect((await setStatus(loan._id, { status: 'returned' })).status).toBe(409);
    await setStatus(loan._id, { status: 'rejected', rejectionReason: 'x' });
    expect((await setStatus(loan._id, { status: 'approved' })).status).toBe(409);
  });

  test('user tidak bisa mengubah status -> 403; status ngawur -> 400', async () => {
    const item = await createItem({ name: 'Kabel', stock: 5 });
    const loan = (await borrow(user.token, { item: item.id, quantity: 1, dueDate: futureDate() })).body.data.loan;
    expect((await setStatus(loan._id, { status: 'approved' }, user.token)).status).toBe(403);
    expect((await setStatus(loan._id, { status: 'ngawur' })).status).toBe(400);
  });
});

describe('Riwayat peminjaman', () => {
  test('user hanya melihat miliknya; detail milik orang lain -> 404; admin melihat semua', async () => {
    const mine = await request(app).get('/api/loans/my').set(auth(other.token));
    expect(mine.status).toBe(200);
    expect(mine.body.data.loans.every((l) => String(l.user) === other.user._id)).toBe(true);

    const userLoan = (await request(app).get('/api/loans/my').set(auth(user.token))).body.data.loans[0];
    expect((await request(app).get(`/api/loans/my/${userLoan._id}`).set(auth(other.token))).status).toBe(404);

    const all = await request(app).get('/api/loans?status=pending&limit=50').set(auth(admin.token));
    expect(all.status).toBe(200);
    expect(all.body.data.loans.every((l) => l.status === 'pending')).toBe(true);
    expect((await request(app).get('/api/loans').set(auth(user.token))).status).toBe(403);
  });
});
