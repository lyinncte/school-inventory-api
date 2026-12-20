const ActivityLog = require('../model/ActivityLog');
const User = require('../model/User');
const AppError = require('../util/AppError');
const { parsePagination, buildPagination, buildSort } = require('../util/query');

const SORT_FIELDS = { createdAt: 'created_at', activityType: 'activityType' };

// Mencatat aktivitas internal. Kegagalan mencatat log tidak boleh menggagalkan proses utama.
exports.log = async ({ user, activityType, description, source = 'internal', metadata }) => {
  try {
    await ActivityLog.create({
      user,
      activityType,
      description,
      source,
      metadata,
      created_by: String(user),
      updated_by: String(user)
    });
  } catch (err) {
    console.error('Gagal mencatat activity log:', err.message);
  }
};

// Tanggal tanpa jam (YYYY-MM-DD) pada endDate dianggap sampai akhir hari tersebut
const endOfRange = (value) => {
  const date = new Date(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) date.setUTCHours(23, 59, 59, 999);
  return date;
};

// Daftar log dengan filter tipe aktivitas & rentang tanggal.
// restrictToUser diisi untuk endpoint "my" (user hanya melihat log miliknya)
exports.list = async (query, restrictToUser) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = { archived: false };

  if (restrictToUser) filter.user = restrictToUser;
  else if (query.user) filter.user = query.user;

  if (query.activityType) {
    const types = query.activityType.split(',').map((t) => t.trim()).filter(Boolean);
    filter.activityType = types.length > 1 ? { $in: types } : types[0];
  }
  if (query.source) filter.source = query.source;

  if (query.startDate || query.endDate) {
    filter.created_at = {};
    if (query.startDate) filter.created_at.$gte = new Date(query.startDate);
    if (query.endDate) filter.created_at.$lte = endOfRange(query.endDate);
  }

  const [logs, total] = await Promise.all([
    ActivityLog.find(filter)
      .populate('user', 'name email')
      .sort(buildSort(query.sort, SORT_FIELDS, { created_at: -1 }))
      .skip(skip)
      .limit(limit),
    ActivityLog.countDocuments(filter)
  ]);

  return { logs, pagination: buildPagination(page, limit, total) };
};

// Callback dari sistem eksternal (diproteksi API Key)
exports.createExternal = async ({ userId, activityType, description }) => {
  const user = await User.findOne({ _id: userId, archived: false });
  if (!user) throw new AppError('User dengan userId tersebut tidak ditemukan', 404);

  return ActivityLog.create({
    user: user._id,
    activityType,
    description,
    source: 'external',
    created_by: 'external-system',
    updated_by: 'external-system'
  });
};
