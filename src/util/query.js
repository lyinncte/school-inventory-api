// Helper umum untuk pagination dan sorting pada endpoint daftar
exports.parsePagination = (query, defaultLimit = 10, maxLimit = 100) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaultLimit, 1), maxLimit);
  return { page, limit, skip: (page - 1) * limit };
};

exports.buildPagination = (page, limit, totalItems) => ({
  page,
  limit,
  totalItems,
  totalPages: Math.ceil(totalItems / limit)
});

// allowed: { namaParameter: 'namaFieldDiDatabase' }, contoh sort=-createdAt,status
exports.buildSort = (sortParam, allowed, defaultSort) => {
  const sort = {};
  (sortParam || '').split(',').filter(Boolean).forEach((raw) => {
    const desc = raw.startsWith('-');
    const field = allowed[desc ? raw.slice(1) : raw];
    if (field) sort[field] = desc ? -1 : 1;
  });
  return Object.keys(sort).length ? sort : defaultSort;
};
