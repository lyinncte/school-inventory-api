const { app, request, connectTestDB, disconnectTestDB, createAdmin, createUser, auth } = require('./helpers');

let admin, user;

beforeAll(async () => {
  await connectTestDB();
  admin = await createAdmin();
  user = await createUser('target@mail.com');
});
afterAll(disconnectTestDB);

const callback = (headers, body) => request(app).post('/api/external/activity').set(headers).send(body);
const KEY = () => ({ 'x-api-key': process.env.EXTERNAL_API_KEY });

describe('Endpoint callback eksternal (API Key)', () => {
  const body = () => ({ userId: user.user._id, activityType: 'external_notification', description: 'Pengingat pengembalian' });

  test('tanpa API Key -> 401', async () => {
    expect((await callback({}, body())).status).toBe(401);
  });

  test('API Key salah -> 403', async () => {
    expect((await callback({ 'x-api-key': 'salah' }, body())).status).toBe(403);
  });

  test('API Key benar -> 201 dan source external', async () => {
    const res = await callback(KEY(), body());
    expect(res.status).toBe(201);
    expect(res.body.data.log.source).toBe('external');
    expect(res.body.data.log.created_by).toBe('external-system');
  });

  test('body tidak valid -> 400; userId tidak ada -> 404', async () => {
    expect((await callback(KEY(), { activityType: 'x' })).status).toBe(400);
    expect((await callback(KEY(), { userId: 'abc', activityType: 'x' })).status).toBe(400);
    expect((await callback(KEY(), { userId: '685d7c91f2a1b123456789ab', activityType: 'x' })).status).toBe(404);
  });

  test('JWT biasa tidak bisa dipakai di endpoint eksternal', async () => {
    const res = await request(app).post('/api/external/activity').set(auth(admin.token)).send(body());
    expect(res.status).toBe(401);
  });
});

describe('Activity log & filter', () => {
  test('log muncul untuk admin; filter activityType dan source', async () => {
    const all = await request(app).get('/api/activity-logs').set(auth(admin.token));
    expect(all.status).toBe(200);
    expect(all.body.pagination.totalItems).toBeGreaterThan(0);

    const ext = await request(app).get('/api/activity-logs?source=external').set(auth(admin.token));
    expect(ext.body.data.logs.every((l) => l.source === 'external')).toBe(true);

    const reg = await request(app).get('/api/activity-logs?activityType=register').set(auth(admin.token));
    expect(reg.body.data.logs.length).toBeGreaterThan(0);
    expect(reg.body.data.logs.every((l) => l.activityType === 'register')).toBe(true);

    const multi = await request(app).get('/api/activity-logs?activityType=register,login').set(auth(admin.token));
    expect(multi.body.data.logs.every((l) => ['register', 'login'].includes(l.activityType))).toBe(true);
  });

  test('filter rentang tanggal', async () => {
    const today = new Date().toISOString().slice(0, 10);
    const inRange = await request(app).get(`/api/activity-logs?startDate=${today}&endDate=${today}`).set(auth(admin.token));
    expect(inRange.body.pagination.totalItems).toBeGreaterThan(0);

    const past = await request(app).get('/api/activity-logs?startDate=2020-01-01&endDate=2020-01-31').set(auth(admin.token));
    expect(past.body.pagination.totalItems).toBe(0);
  });

  test('validasi filter -> 400 (tanggal salah, endDate < startDate)', async () => {
    expect((await request(app).get('/api/activity-logs?startDate=kemarin').set(auth(admin.token))).status).toBe(400);
    const res = await request(app).get('/api/activity-logs?startDate=2026-12-10&endDate=2026-12-01').set(auth(admin.token));
    expect(res.status).toBe(400);
  });

  test('user hanya melihat log miliknya; user ke endpoint admin -> 403', async () => {
    const mine = await request(app).get('/api/activity-logs/my').set(auth(user.token));
    expect(mine.status).toBe(200);
    expect(mine.body.data.logs.every((l) => l.user._id === user.user._id)).toBe(true);
    expect((await request(app).get('/api/activity-logs').set(auth(user.token))).status).toBe(403);
  });
});
