const { app, request, connectTestDB, disconnectTestDB, createAdmin, createUser, auth } = require('./helpers');
const Category = require('../src/model/Category');

let adminToken, userToken, categoryId;

beforeAll(async () => {
  await connectTestDB();
  adminToken = (await createAdmin()).token;
  userToken = (await createUser()).token;
  categoryId = (await Category.create({ name: 'Olahraga' }))._id.toString();
});
afterAll(disconnectTestDB);

const makeItem = (body) =>
  request(app).post('/api/items').set(auth(adminToken))
    .send({ description: 'Deskripsi', category: categoryId, ...body });

describe('CRUD & query barang', () => {
  test('admin membuat barang -> 201; user -> 403; tanpa login -> 401', async () => {
    expect((await makeItem({ name: 'Bola Basket', stock: 10 })).status).toBe(201);
    const asUser = await request(app).post('/api/items').set(auth(userToken)).send({});
    expect(asUser.status).toBe(403);
    expect((await request(app).post('/api/items').send({})).status).toBe(401);
  });

  test('stok negatif / kategori tidak valid -> 400', async () => {
    expect((await makeItem({ name: 'X', stock: -1 })).status).toBe(400);
    const bad = await request(app).post('/api/items').set(auth(adminToken))
      .send({ name: 'Y', description: 'd', stock: 1, category: 'bukan-id' });
    expect(bad.status).toBe(400);
  });

  test('seed beberapa barang untuk uji filter, sort, search, pagination', async () => {
    await makeItem({ name: 'Bola Voli', stock: 3, condition: 'minor_damage' });
    await makeItem({ name: 'Raket Badminton', stock: 20, condition: 'good' });
    await makeItem({ name: 'Matras Senam', stock: 7, condition: 'major_damage' });
  });

  test('GET /api/items publik dengan pagination', async () => {
    const res = await request(app).get('/api/items?page=1&limit=2');
    expect(res.status).toBe(200);
    expect(res.body.data.items).toHaveLength(2);
    expect(res.body.pagination).toMatchObject({ page: 1, limit: 2, totalItems: 4, totalPages: 2 });
  });

  test('search berdasarkan nama', async () => {
    const res = await request(app).get('/api/items?search=bola');
    expect(res.body.data.items.map((i) => i.name).sort()).toEqual(['Bola Basket', 'Bola Voli']);
  });

  test('filter kategori & kondisi', async () => {
    const res = await request(app).get(`/api/items?category=${categoryId}&condition=good`);
    expect(res.body.data.items.every((i) => i.condition === 'good')).toBe(true);
    expect(res.body.pagination.totalItems).toBe(2);
  });

  test('sort stok menurun (-stock)', async () => {
    const res = await request(app).get('/api/items?sort=-stock');
    const stocks = res.body.data.items.map((i) => i.stock);
    expect(stocks).toEqual([...stocks].sort((a, b) => b - a));
  });

  test('parameter tidak valid -> 400', async () => {
    expect((await request(app).get('/api/items?page=abc')).status).toBe(400);
    expect((await request(app).get('/api/items?condition=rusak')).status).toBe(400);
  });

  test('update (200), detail (200), delete soft (200) lalu detail -> 404', async () => {
    const created = await makeItem({ name: 'Item Sementara', stock: 1 });
    const id = created.body.data.item._id;
    const upd = await request(app).put(`/api/items/${id}`).set(auth(adminToken)).send({ stock: 9 });
    expect(upd.status).toBe(200);
    expect(upd.body.data.item.stock).toBe(9);
    expect((await request(app).get(`/api/items/${id}`)).status).toBe(200);
    expect((await request(app).delete(`/api/items/${id}`).set(auth(adminToken))).status).toBe(200);
    expect((await request(app).get(`/api/items/${id}`)).status).toBe(404);
  });
});
