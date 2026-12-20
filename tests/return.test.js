const { app, request, connectTestDB, disconnectTestDB, createAdmin, createUser, createItem, auth, futureDate } = require('./helpers');
const Item = require('../src/model/Item');

let admin, user, other;

beforeAll(async () => {
  await connectTestDB();
  admin = await createAdmin();
  user = await createUser('peminjam@mail.com');
  other = await createUser('lain@mail.com');
});
afterAll(disconnectTestDB);

const stockOf = async (id) => (await Item.findById(id)).stock;

// Membuat loan sampai berstatus "borrowed"
const borrowedLoan = async (stock = 5, qty = 2) => {
  const item = await createItem({ name: `Barang ${Math.random()}`, stock });
  const loan = (await request(app).post('/api/loans').set(auth(user.token))
    .send({ item: item.id, quantity: qty, dueDate: futureDate() })).body.data.loan;
  await request(app).patch(`/api/loans/${loan._id}/status`).set(auth(admin.token)).send({ status: 'approved' });
  await request(app).patch(`/api/loans/${loan._id}/status`).set(auth(admin.token)).send({ status: 'borrowed' });
  return { item, loan };
};

describe('Pengembalian barang', () => {
  test('alur lengkap: ajukan -> verifikasi -> stok kembali, loan returned', async () => {
    const { item, loan } = await borrowedLoan(5, 2);
    expect(await stockOf(item.id)).toBe(3);

    const created = await request(app).post('/api/returns').set(auth(user.token)).send({ loan: loan._id });
    expect(created.status).toBe(201);
    expect(created.body.data.return.status).toBe('pending');
    expect(await stockOf(item.id)).toBe(3); // belum kembali sebelum diverifikasi

    const retId = created.body.data.return._id;
    const verified = await request(app).patch(`/api/returns/${retId}/verify`).set(auth(admin.token)).send({});
    expect(verified.status).toBe(200);
    expect(verified.body.data.return.status).toBe('verified');
    expect(await stockOf(item.id)).toBe(5);

    const loanAfter = await request(app).get(`/api/loans/${loan._id}`).set(auth(admin.token));
    expect(loanAfter.body.data.loan.status).toBe('returned');
    expect(loanAfter.body.data.loan.returnedAt).toBeDefined();
  });

  test('verifikasi dua kali -> 409 dan stok tidak bertambah dobel', async () => {
    const { item, loan } = await borrowedLoan(5, 2);
    const retId = (await request(app).post('/api/returns').set(auth(user.token)).send({ loan: loan._id })).body.data.return._id;
    await request(app).patch(`/api/returns/${retId}/verify`).set(auth(admin.token)).send({});
    const again = await request(app).patch(`/api/returns/${retId}/verify`).set(auth(admin.token)).send({});
    expect(again.status).toBe(409);
    expect(await stockOf(item.id)).toBe(5);
  });

  test('GAGAL: loan belum borrowed (pending) -> 409', async () => {
    const item = await createItem({ name: 'Belum Dipinjam', stock: 5 });
    const loan = (await request(app).post('/api/loans').set(auth(user.token))
      .send({ item: item.id, quantity: 1, dueDate: futureDate() })).body.data.loan;
    const res = await request(app).post('/api/returns').set(auth(user.token)).send({ loan: loan._id });
    expect(res.status).toBe(409);
  });

  test('GAGAL: loan milik orang lain -> 404; pengajuan ganda -> 409; id salah -> 400', async () => {
    const { loan } = await borrowedLoan(5, 1);
    expect((await request(app).post('/api/returns').set(auth(other.token)).send({ loan: loan._id })).status).toBe(404);

    expect((await request(app).post('/api/returns').set(auth(user.token)).send({ loan: loan._id })).status).toBe(201);
    expect((await request(app).post('/api/returns').set(auth(user.token)).send({ loan: loan._id })).status).toBe(409);
    expect((await request(app).post('/api/returns').set(auth(user.token)).send({ loan: 'abc' })).status).toBe(400);
  });

  test('admin menolak pengembalian: stok & status loan tidak berubah', async () => {
    const { item, loan } = await borrowedLoan(5, 2);
    const retId = (await request(app).post('/api/returns').set(auth(user.token)).send({ loan: loan._id })).body.data.return._id;
    const res = await request(app).patch(`/api/returns/${retId}/verify`).set(auth(admin.token))
      .send({ status: 'rejected', notes: 'Barang belum diterima' });
    expect(res.status).toBe(200);
    expect(res.body.data.return.status).toBe('rejected');
    expect(await stockOf(item.id)).toBe(3);
    const l = await request(app).get(`/api/loans/${loan._id}`).set(auth(admin.token));
    expect(l.body.data.loan.status).toBe('borrowed');
  });

  test('riwayat: user melihat miliknya, admin melihat semua, role dijaga', async () => {
    const mine = await request(app).get('/api/returns/my').set(auth(user.token));
    expect(mine.status).toBe(200);
    expect(mine.body.data.returns.length).toBeGreaterThan(0);

    const none = await request(app).get('/api/returns/my').set(auth(other.token));
    expect(none.body.data.returns).toHaveLength(0);

    const all = await request(app).get('/api/returns?status=verified').set(auth(admin.token));
    expect(all.status).toBe(200);
    expect(all.body.data.returns.every((r) => r.status === 'verified')).toBe(true);

    expect((await request(app).get('/api/returns').set(auth(user.token))).status).toBe(403);
    expect((await request(app).patch('/api/returns/685d7c91f2a1b123456789ab/verify').set(auth(user.token)).send({})).status).toBe(403);
  });
});
