const { app, request, connectTestDB, disconnectTestDB, createAdmin, createUser, auth } = require('./helpers');

beforeAll(connectTestDB);
afterAll(disconnectTestDB);

describe('Auth & otorisasi', () => {
  test('register berhasil (201), role selalu user walau mencoba mengirim role admin', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Budi', email: 'budi@mail.com', password: '123456', role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('user');
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.body.data.token).toBeDefined();
  });

  test('register email duplikat -> 409', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Budi 2', email: 'budi@mail.com', password: '123456' });
    expect(res.status).toBe(409);
  });

  test('register data tidak valid -> 400', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'salah', password: '1' });
    expect(res.status).toBe(400);
  });

  test('login berhasil -> 200 dan mengembalikan token', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'budi@mail.com', password: '123456' });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeDefined();
  });

  test('login password salah -> 401', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'budi@mail.com', password: 'salah123' });
    expect(res.status).toBe(401);
  });

  test('GET /api/auth/me tanpa token -> 401, dengan token -> 200', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    const { token } = await createUser('me@mail.com');
    const res = await request(app).get('/api/auth/me').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('me@mail.com');
  });

  test('user biasa mengakses endpoint admin -> 403', async () => {
    const { token } = await createUser('biasa@mail.com');
    const res = await request(app).post('/api/categories').set(auth(token)).send({ name: 'X' });
    expect(res.status).toBe(403);
  });

  test('admin boleh mengakses endpoint admin -> 201', async () => {
    const { token } = await createAdmin();
    const res = await request(app).post('/api/categories').set(auth(token)).send({ name: 'Elektronik' });
    expect(res.status).toBe(201);
  });
});
