const loanService = require('../service/loanService');
const catchAsync = require('../util/catchAsync');

exports.create = catchAsync(async (req, res) => {
  const loan = await loanService.create(req.body, req.user);
  res.status(201).json({
    status: 'success',
    message: 'Pengajuan peminjaman berhasil dibuat dan menunggu verifikasi admin',
    data: { loan }
  });
});

exports.getMine = catchAsync(async (req, res) => {
  const { loans, pagination } = await loanService.getMine(req.user, req.query);
  res.status(200).json({ status: 'success', results: loans.length, pagination, data: { loans } });
});

exports.getMineById = catchAsync(async (req, res) => {
  const loan = await loanService.getMineById(req.params.id, req.user);
  res.status(200).json({ status: 'success', data: { loan } });
});

exports.getAll = catchAsync(async (req, res) => {
  const { loans, pagination } = await loanService.getAll(req.query);
  res.status(200).json({ status: 'success', results: loans.length, pagination, data: { loans } });
});

exports.getOne = catchAsync(async (req, res) => {
  const loan = await loanService.getById(req.params.id);
  res.status(200).json({ status: 'success', data: { loan } });
});

exports.updateStatus = catchAsync(async (req, res) => {
  const loan = await loanService.updateStatus(req.params.id, req.body, req.user);
  res.status(200).json({
    status: 'success',
    message: `Status peminjaman berhasil diubah menjadi ${loan.status}`,
    data: { loan }
  });
});
