const Return = require('../model/Return');
const Loan = require('../model/Loan');
const Item = require('../model/Item');
const AppError = require('../util/AppError');
const ACTIVITY = require('../util/activityTypes');
const activityLogService = require('./activityLogService');
const { parsePagination, buildPagination, buildSort } = require('../util/query');

const SORT_FIELDS = { createdAt: 'created_at', returnDate: 'returnDate', status: 'status' };

const list = async (baseFilter, query, populateUser) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = { ...baseFilter, archived: false };
  if (query.status) filter.status = query.status;
  if (populateUser && query.user) filter.user = query.user;

  let find = Return.find(filter)
    .populate('loan', 'itemSnapshot quantity status dueDate')
    .sort(buildSort(query.sort, SORT_FIELDS, { created_at: -1 }))
    .skip(skip)
    .limit(limit);
  if (populateUser) find = find.populate('user', 'name email');

  const [returns, total] = await Promise.all([find, Return.countDocuments(filter)]);
  return { returns, pagination: buildPagination(page, limit, total) };
};

// ---------- User ----------
exports.create = async ({ loan: loanId, conditionOnReturn, notes }, user) => {
  // Hanya loan milik sendiri yang boleh dikembalikan
  const loan = await Loan.findOne({ _id: loanId, user: user._id, archived: false });
  if (!loan) throw new AppError('Peminjaman tidak ditemukan', 404);

  if (!['borrowed', 'overdue'].includes(loan.status)) {
    throw new AppError(
      `Peminjaman berstatus "${loan.status}" tidak dapat dikembalikan. Pengembalian hanya untuk status borrowed atau overdue`,
      409
    );
  }

  const existing = await Return.findOne({ loan: loan._id, status: 'pending', archived: false });
  if (existing) {
    throw new AppError('Pengajuan pengembalian untuk peminjaman ini masih menunggu verifikasi', 409);
  }

  const created = await Return.create({
    loan: loan._id,
    user: user._id,
    conditionOnReturn,
    notes,
    status: 'pending',
    created_by: user.id,
    updated_by: user.id
  });

  await activityLogService.log({
    user: user._id,
    activityType: ACTIVITY.RETURN_REQUESTED,
    description: `User mengajukan pengembalian "${loan.itemSnapshot.name}"`,
    metadata: { returnId: created._id, loanId: loan._id }
  });
  return created;
};

exports.getMine = (user, query) => list({ user: user._id }, query, false);

// ---------- Admin ----------
exports.getAll = (query) => list({}, query, true);

exports.verify = async (id, { status = 'verified', notes, conditionOnReturn }, admin) => {
  const ret = await Return.findOne({ _id: id, archived: false });
  if (!ret) throw new AppError('Pengembalian tidak ditemukan', 404);
  if (ret.status !== 'pending') {
    throw new AppError(`Pengembalian ini sudah diproses (status: ${ret.status})`, 409);
  }

  const changes = { status, verifiedBy: admin._id, updated_by: admin.id };
  if (notes !== undefined) changes.notes = notes;
  if (conditionOnReturn) changes.conditionOnReturn = conditionOnReturn;

  // Klaim transisi pending -> verified/rejected (mencegah verifikasi ganda)
  const claimed = await Return.findOneAndUpdate(
    { _id: ret._id, status: 'pending' },
    changes,
    { returnDocument: 'after' }
  );
  if (!claimed) throw new AppError('Pengembalian sudah diproses, muat ulang data', 409);

  if (status === 'rejected') {
    await activityLogService.log({
      user: admin._id,
      activityType: ACTIVITY.RETURN_REJECTED,
      description: 'Admin menolak pengajuan pengembalian',
      metadata: { returnId: ret._id, loanId: ret.loan }
    });
    return claimed;
  }

  // Tutup loan: borrowed/overdue -> returned
  const loan = await Loan.findOneAndUpdate(
    { _id: ret.loan, status: { $in: ['borrowed', 'overdue'] } },
    { status: 'returned', returnedAt: ret.returnDate || new Date(), updated_by: admin.id },
    { returnDocument: 'after' }
  );
  if (!loan) {
    await Return.updateOne({ _id: ret._id }, { status: 'pending', $unset: { verifiedBy: 1 } });
    throw new AppError('Status peminjaman tidak valid untuk diselesaikan', 409);
  }

  // Kembalikan stok
  const item = await Item.findOneAndUpdate(
    { _id: loan.item },
    { $inc: { stock: loan.quantity }, updated_by: admin.id },
    { returnDocument: 'after' }
  );

  await activityLogService.log({
    user: admin._id,
    activityType: ACTIVITY.RETURN_VERIFIED,
    description: `Admin memverifikasi pengembalian "${loan.itemSnapshot.name}", stok kembali`,
    metadata: { returnId: ret._id, loanId: loan._id, stockNow: item ? item.stock : null }
  });
  return claimed;
};
