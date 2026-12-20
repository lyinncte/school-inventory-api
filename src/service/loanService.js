const Loan = require('../model/Loan');
const Item = require('../model/Item');
const AppError = require('../util/AppError');
const ACTIVITY = require('../util/activityTypes');
const activityLogService = require('./activityLogService');
const { parsePagination, buildPagination, buildSort } = require('../util/query');

// Alur status yang boleh dilakukan admin lewat PATCH /api/loans/:id/status
// returned  -> hanya lewat verifikasi return (PATCH /api/returns/:id/verify)
// overdue   -> otomatis oleh sistem (markOverdue)
const TRANSITIONS = {
  pending: ['approved', 'rejected'],
  approved: ['borrowed'],
  borrowed: [],
  overdue: [],
  returned: [],
  rejected: []
};

const SORT_FIELDS = {
  createdAt: 'created_at',
  dueDate: 'dueDate',
  status: 'status',
  quantity: 'quantity'
};

// Sistem otomatis menandai peminjaman yang melewati jatuh tempo sebagai overdue
const markOverdue = () =>
  Loan.updateMany(
    { status: 'borrowed', dueDate: { $lt: new Date() }, archived: false },
    { status: 'overdue', updated_by: 'system' }
  );

const findLoan = async (filter) => {
  const loan = await Loan.findOne({ ...filter, archived: false });
  if (!loan) throw new AppError('Peminjaman tidak ditemukan', 404);
  return loan;
};

const list = async (baseFilter, query, populateUser) => {
  await markOverdue();
  const { page, limit, skip } = parsePagination(query);
  const filter = { ...baseFilter, archived: false };
  if (query.status) filter.status = query.status;
  if (populateUser && query.user) filter.user = query.user;

  let find = Loan.find(filter)
    .sort(buildSort(query.sort, SORT_FIELDS, { created_at: -1 }))
    .skip(skip)
    .limit(limit);
  if (populateUser) find = find.populate('user', 'name email');

  const [loans, total] = await Promise.all([find, Loan.countDocuments(filter)]);
  return { loans, pagination: buildPagination(page, limit, total) };
};

// ---------- User ----------
exports.create = async ({ item: itemId, quantity, dueDate, notes }, user) => {
  const item = await Item.findOne({ _id: itemId, archived: false }).populate('category', 'name');
  if (!item) throw new AppError('Barang tidak ditemukan', 404);

  // Stok dicek di server terhadap data terkini, bukan nilai dari client
  if (item.stock < quantity) {
    throw new AppError(
      `Stok tidak mencukupi. Tersedia: ${item.stock}, diminta: ${quantity}`,
      409
    );
  }

  const loan = await Loan.create({
    user: user._id,
    item: item._id,
    // Snapshot: riwayat tidak berubah walau admin mengubah data barang
    itemSnapshot: {
      name: item.name,
      categoryName: item.category ? item.category.name : 'Tanpa kategori'
    },
    quantity,
    dueDate,
    notes,
    status: 'pending',
    created_by: user.id,
    updated_by: user.id
  });

  await activityLogService.log({
    user: user._id,
    activityType: ACTIVITY.LOAN_CREATED,
    description: `User mengajukan peminjaman ${quantity}x "${item.name}"`,
    metadata: { loanId: loan._id, itemId: item._id }
  });
  return loan;
};

exports.getMine = (user, query) => list({ user: user._id }, query, false);
exports.getMineById = (id, user) => findLoan({ _id: id, user: user._id });

// ---------- Admin ----------
exports.getAll = (query) => list({}, query, true);

exports.getById = async (id) => {
  await markOverdue();
  const loan = await Loan.findOne({ _id: id, archived: false }).populate('user', 'name email');
  if (!loan) throw new AppError('Peminjaman tidak ditemukan', 404);
  return loan;
};

exports.updateStatus = async (id, { status, rejectionReason }, admin) => {
  const loan = await findLoan({ _id: id });

  if (['returned', 'overdue'].includes(status)) {
    throw new AppError(
      `Status "${status}" tidak bisa diubah manual. returned lewat verifikasi return, overdue diatur otomatis oleh sistem`,
      409
    );
  }
  if (!(TRANSITIONS[loan.status] || []).includes(status)) {
    throw new AppError(
      `Transisi status dari "${loan.status}" ke "${status}" tidak diperbolehkan`,
      409
    );
  }

  const staleMessage = 'Status peminjaman sudah berubah, muat ulang data';
  const meta = { loanId: loan._id, borrower: loan.user };

  if (status === 'approved') {
    // 1. Klaim transisi pending -> approved (mencegah dua admin menyetujui bersamaan)
    const approved = await Loan.findOneAndUpdate(
      { _id: loan._id, status: 'pending' },
      { status: 'approved', verifiedBy: admin._id, verifiedAt: new Date(), updated_by: admin.id },
      { returnDocument: 'after' }
    );
    if (!approved) throw new AppError(staleMessage, 409);

    // 2. Kurangi stok secara atomik; syarat stock >= quantity mencegah stok negatif
    const item = await Item.findOneAndUpdate(
      { _id: loan.item, archived: false, stock: { $gte: loan.quantity } },
      { $inc: { stock: -loan.quantity }, updated_by: admin.id },
      { returnDocument: 'after' }
    );
    if (!item) {
      // Stok tidak cukup: batalkan perubahan status
      await Loan.updateOne(
        { _id: loan._id },
        { status: 'pending', $unset: { verifiedBy: 1, verifiedAt: 1 } }
      );
      throw new AppError('Stok barang tidak mencukupi untuk menyetujui peminjaman ini', 409);
    }

    await activityLogService.log({
      user: admin._id,
      activityType: ACTIVITY.LOAN_APPROVED,
      description: `Admin menyetujui peminjaman ${loan.quantity}x "${loan.itemSnapshot.name}"`,
      metadata: { ...meta, remainingStock: item.stock }
    });
    return approved;
  }

  if (status === 'rejected') {
    const rejected = await Loan.findOneAndUpdate(
      { _id: loan._id, status: 'pending' },
      {
        status: 'rejected',
        rejectionReason,
        verifiedBy: admin._id,
        verifiedAt: new Date(),
        updated_by: admin.id
      },
      { returnDocument: 'after' }
    );
    if (!rejected) throw new AppError(staleMessage, 409);

    await activityLogService.log({
      user: admin._id,
      activityType: ACTIVITY.LOAN_REJECTED,
      description: `Admin menolak peminjaman "${loan.itemSnapshot.name}"`,
      metadata: { ...meta, rejectionReason }
    });
    return rejected;
  }

  // status === 'borrowed'
  const borrowed = await Loan.findOneAndUpdate(
    { _id: loan._id, status: 'approved' },
    { status: 'borrowed', updated_by: admin.id },
    { returnDocument: 'after' }
  );
  if (!borrowed) throw new AppError(staleMessage, 409);

  await activityLogService.log({
    user: admin._id,
    activityType: ACTIVITY.LOAN_BORROWED,
    description: `Barang "${loan.itemSnapshot.name}" diserahkan kepada peminjam`,
    metadata: meta
  });
  return borrowed;
};

exports.markOverdue = markOverdue;
