const returnService = require('../service/returnService');
const catchAsync = require('../util/catchAsync');

exports.create = catchAsync(async (req, res) => {
  const result = await returnService.create(req.body, req.user);
  res.status(201).json({
    status: 'success',
    message: 'Pengajuan pengembalian berhasil dibuat dan menunggu verifikasi admin',
    data: { return: result }
  });
});

exports.getMine = catchAsync(async (req, res) => {
  const { returns, pagination } = await returnService.getMine(req.user, req.query);
  res.status(200).json({ status: 'success', results: returns.length, pagination, data: { returns } });
});

exports.getAll = catchAsync(async (req, res) => {
  const { returns, pagination } = await returnService.getAll(req.query);
  res.status(200).json({ status: 'success', results: returns.length, pagination, data: { returns } });
});

exports.verify = catchAsync(async (req, res) => {
  const result = await returnService.verify(req.params.id, req.body, req.user);
  res.status(200).json({
    status: 'success',
    message:
      result.status === 'verified'
        ? 'Pengembalian diverifikasi, stok dikembalikan dan peminjaman ditutup'
        : 'Pengembalian ditolak',
    data: { return: result }
  });
});
