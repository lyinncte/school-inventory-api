const categoryService = require('../service/categoryService');
const catchAsync = require('../util/catchAsync');

exports.getAll = catchAsync(async (req, res) => {
  const categories = await categoryService.getAll();
  res.status(200).json({
    status: 'success',
    results: categories.length,
    data: { categories }
  });
});

exports.getOne = catchAsync(async (req, res) => {
  const category = await categoryService.getById(req.params.id);
  res.status(200).json({ status: 'success', data: { category } });
});

exports.create = catchAsync(async (req, res) => {
  const category = await categoryService.create(req.body, req.user);
  res.status(201).json({
    status: 'success',
    message: 'Kategori berhasil dibuat',
    data: { category }
  });
});

exports.update = catchAsync(async (req, res) => {
  const category = await categoryService.update(req.params.id, req.body, req.user);
  res.status(200).json({
    status: 'success',
    message: 'Kategori berhasil diperbarui',
    data: { category }
  });
});

exports.remove = catchAsync(async (req, res) => {
  await categoryService.remove(req.params.id, req.user);
  res.status(200).json({ status: 'success', message: 'Kategori berhasil dihapus' });
});
