const itemService = require('../service/itemService');
const catchAsync = require('../util/catchAsync');

exports.getAll = catchAsync(async (req, res) => {
  const { items, pagination } = await itemService.getAll(req.query);
  res.status(200).json({
    status: 'success',
    results: items.length,
    pagination,
    data: { items }
  });
});

exports.getOne = catchAsync(async (req, res) => {
  const item = await itemService.getById(req.params.id);
  res.status(200).json({ status: 'success', data: { item } });
});

exports.create = catchAsync(async (req, res) => {
  const item = await itemService.create(req.body, req.user);
  res.status(201).json({
    status: 'success',
    message: 'Barang berhasil dibuat',
    data: { item }
  });
});

exports.update = catchAsync(async (req, res) => {
  const item = await itemService.update(req.params.id, req.body, req.user);
  res.status(200).json({
    status: 'success',
    message: 'Barang berhasil diperbarui',
    data: { item }
  });
});

exports.remove = catchAsync(async (req, res) => {
  await itemService.remove(req.params.id, req.user);
  res.status(200).json({ status: 'success', message: 'Barang berhasil dihapus' });
});
