// Dokumentasi API (OpenAPI 3.0) yang ditampilkan Swagger UI di /api-docs
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema) => ({ 'application/json': { schema } });
const ok = (description, schema) => ({ description, content: json(schema) });
const fail = (description) => ({ description, content: json(ref('Error')) });
const bearer = [{ bearerAuth: [] }];
const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'string', example: '685d7c91f2a1b123456789ab' } };
const q = (name, schema, description) => ({ name, in: 'query', required: false, schema, description });

const pageParams = [
  q('page', { type: 'integer', minimum: 1, default: 1 }, 'Nomor halaman'),
  q('limit', { type: 'integer', minimum: 1, maximum: 100, default: 10 }, 'Jumlah data per halaman')
];

const wrap = (name, key, schema, extra = {}) => ({
  type: 'object',
  properties: { status: { type: 'string', example: 'success' }, message: { type: 'string' }, ...extra, data: { type: 'object', properties: { [key]: schema } } }
});
const paged = (key, name) =>
  wrap(name, key, { type: 'array', items: ref(name) }, { results: { type: 'integer' }, pagination: ref('Pagination') });

const common = { 400: fail('Validasi gagal'), 401: fail('Belum login / token tidak valid'), 403: fail('Role tidak diizinkan') };

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'School Inventory API',
    version: '1.0.0',
    description:
      'REST API Sistem Inventaris Sekolah (Node.js, Express, MongoDB).\n\n' +
      '**Cara memakai:** jalankan POST /api/auth/login, salin `token`, klik tombol **Authorize** lalu tempel token (tanpa kata "Bearer"). ' +
      'Untuk endpoint /api/external/activity, isi header `x-api-key` lewat Authorize pada bagian apiKeyAuth.'
  },
  servers: [{ url: '/', description: 'Server saat ini' }],
  tags: ['Auth', 'Category', 'Item', 'Loan', 'Return', 'Activity Log', 'External Callback'].map((name) => ({ name })),
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      apiKeyAuth: { type: 'apiKey', in: 'header', name: 'x-api-key' }
    },
    schemas: {
      Error: { type: 'object', properties: { status: { type: 'string', example: 'fail' }, message: { type: 'string' } } },
      Pagination: {
        type: 'object',
        properties: { page: { type: 'integer' }, limit: { type: 'integer' }, totalItems: { type: 'integer' }, totalPages: { type: 'integer' } }
      },
      User: {
        type: 'object',
        properties: {
          _id: { type: 'string' }, name: { type: 'string' }, email: { type: 'string' },
          role: { type: 'string', enum: ['user', 'admin'] },
          created_by: { type: 'string' }, updated_by: { type: 'string' },
          created_at: { type: 'string', format: 'date-time' }, updated_at: { type: 'string', format: 'date-time' },
          archived: { type: 'boolean' }
        }
      },
      Category: {
        type: 'object',
        properties: { _id: { type: 'string' }, name: { type: 'string' }, description: { type: 'string' }, archived: { type: 'boolean' } }
      },
      Item: {
        type: 'object',
        properties: {
          _id: { type: 'string' }, name: { type: 'string' }, description: { type: 'string' },
          stock: { type: 'integer' }, condition: { type: 'string', enum: ['good', 'minor_damage', 'major_damage'] },
          imageUrl: { type: 'string' }, category: { type: 'object', properties: { _id: { type: 'string' }, name: { type: 'string' } } },
          archived: { type: 'boolean' }
        }
      },
      Loan: {
        type: 'object',
        properties: {
          _id: { type: 'string' }, user: { type: 'string' }, item: { type: 'string' },
          itemSnapshot: { type: 'object', properties: { name: { type: 'string' }, categoryName: { type: 'string' } } },
          quantity: { type: 'integer' },
          status: { type: 'string', enum: ['pending', 'approved', 'borrowed', 'returned', 'rejected', 'overdue'] },
          loanDate: { type: 'string', format: 'date-time' }, dueDate: { type: 'string', format: 'date-time' },
          returnedAt: { type: 'string', format: 'date-time' }, notes: { type: 'string' }, rejectionReason: { type: 'string' }
        }
      },
      Return: {
        type: 'object',
        properties: {
          _id: { type: 'string' }, loan: { type: 'string' }, user: { type: 'string' },
          returnDate: { type: 'string', format: 'date-time' },
          conditionOnReturn: { type: 'string', enum: ['good', 'minor_damage', 'major_damage'] },
          status: { type: 'string', enum: ['pending', 'verified', 'rejected'] }, notes: { type: 'string' }
        }
      },
      ActivityLog: {
        type: 'object',
        properties: {
          _id: { type: 'string' }, user: { type: 'string' }, activityType: { type: 'string', example: 'login' },
          description: { type: 'string' }, source: { type: 'string', enum: ['internal', 'external'] },
          created_at: { type: 'string', format: 'date-time' }
        }
      }
    }
  },
  paths: {
    '/api/auth/register': {
      post: {
        tags: ['Auth'], summary: 'Registrasi user baru (role otomatis user)',
        requestBody: { required: true, content: json({ type: 'object', required: ['name', 'email', 'password'], properties: { name: { type: 'string', example: 'Budi' }, email: { type: 'string', example: 'budi@mail.com' }, password: { type: 'string', example: '123456' } } }) },
        responses: { 201: ok('Registrasi berhasil', wrap('User', 'user', ref('User'), { token: { type: 'string' } })), 400: fail('Validasi gagal'), 409: fail('Email sudah terdaftar') }
      }
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'], summary: 'Login dan dapatkan token JWT',
        requestBody: { required: true, content: json({ type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', example: 'admin@sekolah.sch.id' }, password: { type: 'string', example: 'Admin123!' } } }) },
        responses: { 200: ok('Login berhasil (data.token)', wrap('User', 'user', ref('User'))), 400: fail('Validasi gagal'), 401: fail('Email atau password salah') }
      }
    },
    '/api/auth/me': {
      get: { tags: ['Auth'], summary: 'Profil user yang sedang login', security: bearer, responses: { 200: ok('Profil', wrap('User', 'user', ref('User'))), 401: fail('Belum login') } }
    },

    '/api/categories': {
      get: { tags: ['Category'], summary: 'Daftar kategori (publik)', responses: { 200: ok('Daftar kategori', wrap('Category', 'categories', { type: 'array', items: ref('Category') }, { results: { type: 'integer' } })) } },
      post: {
        tags: ['Category'], summary: 'Buat kategori (admin)', security: bearer,
        requestBody: { required: true, content: json({ type: 'object', required: ['name'], properties: { name: { type: 'string', example: 'Elektronik' }, description: { type: 'string' } } }) },
        responses: { 201: ok('Dibuat', wrap('Category', 'category', ref('Category'))), ...common, 409: fail('Nama kategori sudah dipakai') }
      }
    },
    '/api/categories/{id}': {
      get: { tags: ['Category'], summary: 'Detail kategori (publik)', parameters: [idParam], responses: { 200: ok('Detail', wrap('Category', 'category', ref('Category'))), 400: fail('Id tidak valid'), 404: fail('Tidak ditemukan') } },
      put: {
        tags: ['Category'], summary: 'Perbarui kategori (admin)', security: bearer, parameters: [idParam],
        requestBody: { required: true, content: json({ type: 'object', properties: { name: { type: 'string' }, description: { type: 'string' } } }) },
        responses: { 200: ok('Diperbarui', wrap('Category', 'category', ref('Category'))), ...common, 404: fail('Tidak ditemukan'), 409: fail('Nama sudah dipakai') }
      },
      delete: { tags: ['Category'], summary: 'Hapus (arsip) kategori (admin)', security: bearer, parameters: [idParam], responses: { 200: { description: 'Dihapus' }, ...common, 404: fail('Tidak ditemukan'), 409: fail('Kategori masih dipakai barang') } }
    },

    '/api/items': {
      get: {
        tags: ['Item'], summary: 'Daftar barang + search, filter, sort, pagination (publik)',
        parameters: [
          q('search', { type: 'string' }, 'Cari berdasarkan nama/deskripsi'),
          q('category', { type: 'string' }, 'Filter id kategori'),
          q('condition', { type: 'string', enum: ['good', 'minor_damage', 'major_damage'] }, 'Filter kondisi'),
          q('sort', { type: 'string', example: '-stock' }, 'name, stock, condition, createdAt (awali "-" untuk descending)'),
          ...pageParams
        ],
        responses: { 200: ok('Daftar barang', paged('items', 'Item')), 400: fail('Parameter tidak valid') }
      },
      post: {
        tags: ['Item'], summary: 'Buat barang (admin)', security: bearer,
        requestBody: { required: true, content: json({ type: 'object', required: ['name', 'description', 'stock', 'category'], properties: { name: { type: 'string' }, description: { type: 'string' }, stock: { type: 'integer', minimum: 0 }, condition: { type: 'string', enum: ['good', 'minor_damage', 'major_damage'] }, imageUrl: { type: 'string' }, category: { type: 'string', description: 'Id kategori' } } }) },
        responses: { 201: ok('Dibuat', wrap('Item', 'item', ref('Item'))), ...common, 404: fail('Kategori tidak ditemukan') }
      }
    },
    '/api/items/{id}': {
      get: { tags: ['Item'], summary: 'Detail barang (publik)', parameters: [idParam], responses: { 200: ok('Detail', wrap('Item', 'item', ref('Item'))), 400: fail('Id tidak valid'), 404: fail('Tidak ditemukan') } },
      put: {
        tags: ['Item'], summary: 'Perbarui barang (admin)', security: bearer, parameters: [idParam],
        requestBody: { required: true, content: json({ type: 'object', properties: { name: { type: 'string' }, description: { type: 'string' }, stock: { type: 'integer' }, condition: { type: 'string' }, imageUrl: { type: 'string' }, category: { type: 'string' } } }) },
        responses: { 200: ok('Diperbarui', wrap('Item', 'item', ref('Item'))), ...common, 404: fail('Tidak ditemukan') }
      },
      delete: { tags: ['Item'], summary: 'Hapus (soft delete) barang (admin)', security: bearer, parameters: [idParam], responses: { 200: { description: 'Dihapus' }, ...common, 404: fail('Tidak ditemukan') } }
    },

    '/api/loans': {
      post: {
        tags: ['Loan'], summary: 'Ajukan peminjaman (user). Stok dicek di server, status awal pending', security: bearer,
        requestBody: { required: true, content: json({ type: 'object', required: ['item', 'quantity', 'dueDate'], properties: { item: { type: 'string', description: 'Id barang' }, quantity: { type: 'integer', minimum: 1, example: 2 }, dueDate: { type: 'string', example: '2027-01-31' }, notes: { type: 'string' } } }) },
        responses: { 201: ok('Pengajuan dibuat', wrap('Loan', 'loan', ref('Loan'))), ...common, 404: fail('Barang tidak ditemukan'), 409: fail('Stok tidak mencukupi') }
      },
      get: {
        tags: ['Loan'], summary: 'Daftar semua peminjaman (admin)', security: bearer,
        parameters: [q('status', { type: 'string', enum: ['pending', 'approved', 'borrowed', 'returned', 'rejected', 'overdue'] }, 'Filter status'), q('user', { type: 'string' }, 'Filter id user'), q('sort', { type: 'string', example: '-createdAt' }, 'createdAt, dueDate, status, quantity'), ...pageParams],
        responses: { 200: ok('Daftar peminjaman', paged('loans', 'Loan')), ...common }
      }
    },
    '/api/loans/my': {
      get: {
        tags: ['Loan'], summary: 'Riwayat peminjaman milik sendiri (user)', security: bearer,
        parameters: [q('status', { type: 'string' }, 'Filter status'), q('sort', { type: 'string' }, 'createdAt, dueDate, status, quantity'), ...pageParams],
        responses: { 200: ok('Riwayat', paged('loans', 'Loan')), ...common }
      }
    },
    '/api/loans/my/{id}': {
      get: { tags: ['Loan'], summary: 'Detail peminjaman milik sendiri (user)', security: bearer, parameters: [idParam], responses: { 200: ok('Detail', wrap('Loan', 'loan', ref('Loan'))), ...common, 404: fail('Tidak ditemukan / bukan milik Anda') } }
    },
    '/api/loans/{id}': {
      get: { tags: ['Loan'], summary: 'Detail peminjaman mana pun (admin)', security: bearer, parameters: [idParam], responses: { 200: ok('Detail', wrap('Loan', 'loan', ref('Loan'))), ...common, 404: fail('Tidak ditemukan') } }
    },
    '/api/loans/{id}/status': {
      patch: {
        tags: ['Loan'], summary: 'Ubah status peminjaman (admin): pending→approved/rejected, approved→borrowed', security: bearer, parameters: [idParam],
        description: 'approved mengurangi stok. rejected tidak mengubah stok dan wajib menyertakan rejectionReason. returned hanya lewat verifikasi return.',
        requestBody: { required: true, content: json({ type: 'object', required: ['status'], properties: { status: { type: 'string', enum: ['approved', 'rejected', 'borrowed'] }, rejectionReason: { type: 'string', example: 'Barang sedang dipakai kegiatan sekolah' } } }) },
        responses: { 200: ok('Status diubah', wrap('Loan', 'loan', ref('Loan'))), ...common, 404: fail('Tidak ditemukan'), 409: fail('Transisi tidak diperbolehkan / stok tidak cukup') }
      }
    },

    '/api/returns': {
      post: {
        tags: ['Return'], summary: 'Ajukan pengembalian berdasarkan loan (user)', security: bearer,
        requestBody: { required: true, content: json({ type: 'object', required: ['loan'], properties: { loan: { type: 'string', description: 'Id peminjaman berstatus borrowed/overdue' }, conditionOnReturn: { type: 'string', enum: ['good', 'minor_damage', 'major_damage'] }, notes: { type: 'string' } } }) },
        responses: { 201: ok('Pengajuan dibuat', wrap('Return', 'return', ref('Return'))), ...common, 404: fail('Peminjaman tidak ditemukan'), 409: fail('Status loan tidak valid / sudah ada pengajuan pending') }
      },
      get: {
        tags: ['Return'], summary: 'Daftar semua pengembalian (admin)', security: bearer,
        parameters: [q('status', { type: 'string', enum: ['pending', 'verified', 'rejected'] }, 'Filter status'), q('user', { type: 'string' }, 'Filter id user'), ...pageParams],
        responses: { 200: ok('Daftar pengembalian', paged('returns', 'Return')), ...common }
      }
    },
    '/api/returns/my': {
      get: { tags: ['Return'], summary: 'Riwayat pengembalian milik sendiri (user)', security: bearer, parameters: [q('status', { type: 'string' }, 'Filter status'), ...pageParams], responses: { 200: ok('Riwayat', paged('returns', 'Return')), ...common } }
    },
    '/api/returns/{id}/verify': {
      patch: {
        tags: ['Return'], summary: 'Verifikasi pengembalian (admin): stok kembali, loan menjadi returned', security: bearer, parameters: [idParam],
        requestBody: { content: json({ type: 'object', properties: { status: { type: 'string', enum: ['verified', 'rejected'], default: 'verified' }, conditionOnReturn: { type: 'string', enum: ['good', 'minor_damage', 'major_damage'] }, notes: { type: 'string' } } }) },
        responses: { 200: ok('Diverifikasi', wrap('Return', 'return', ref('Return'))), ...common, 404: fail('Tidak ditemukan'), 409: fail('Sudah diproses') }
      }
    },

    '/api/activity-logs': {
      get: {
        tags: ['Activity Log'], summary: 'Daftar seluruh activity log + filter (admin)', security: bearer,
        parameters: [
          q('activityType', { type: 'string', example: 'login,loan_created' }, 'Tipe aktivitas (pisahkan koma untuk lebih dari satu)'),
          q('startDate', { type: 'string', example: '2026-12-01' }, 'Tanggal awal (ISO)'),
          q('endDate', { type: 'string', example: '2026-12-31' }, 'Tanggal akhir (ISO)'),
          q('source', { type: 'string', enum: ['internal', 'external'] }, 'Sumber log'),
          q('user', { type: 'string' }, 'Filter id user'),
          q('sort', { type: 'string', example: '-createdAt' }, 'createdAt, activityType'),
          ...pageParams
        ],
        responses: { 200: ok('Daftar log', paged('logs', 'ActivityLog')), ...common }
      }
    },
    '/api/activity-logs/my': {
      get: {
        tags: ['Activity Log'], summary: 'Activity log milik sendiri (user)', security: bearer,
        parameters: [q('activityType', { type: 'string' }, 'Tipe aktivitas'), q('startDate', { type: 'string' }, 'Tanggal awal'), q('endDate', { type: 'string' }, 'Tanggal akhir'), ...pageParams],
        responses: { 200: ok('Log milik sendiri', paged('logs', 'ActivityLog')), ...common }
      }
    },

    '/api/external/activity': {
      post: {
        tags: ['External Callback'], summary: 'Callback sistem eksternal (wajib header x-api-key)', security: [{ apiKeyAuth: [] }],
        requestBody: { required: true, content: json({ type: 'object', required: ['userId', 'activityType'], properties: { userId: { type: 'string', example: '685d7c91f2a1b123456789ab' }, activityType: { type: 'string', example: 'external_notification' }, description: { type: 'string', example: 'Notifikasi pengingat pengembalian dari sistem sekolah' } } }) },
        responses: { 201: ok('Log tercatat', wrap('ActivityLog', 'log', ref('ActivityLog'))), 400: fail('Validasi gagal'), 401: fail('API Key tidak ditemukan'), 403: fail('API Key tidak valid'), 404: fail('User tidak ditemukan'), 429: fail('Terlalu banyak request') }
      }
    }
  }
};
