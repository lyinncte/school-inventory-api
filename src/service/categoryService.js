const Category = require('../model/Category');
const Item = require('../model/Item');
const AppError = require('../util/AppError');
const ACTIVITY = require('../util/activityTypes');
const activityLogService = require('./activityLogService');

const findActive = async (id) => {
  const category = await Category.findOne({ _id: id, archived: false });
  if (!category) throw new AppError('Kategori tidak ditemukan', 404);
  return category;
};

exports.getAll = () => Category.find({ archived: false }).sort('name');

exports.getById = (id) => findActive(id);

exports.create = async ({ name, description }, actor) => {
  const duplicate = await Category.findOne({ name, archived: false });
  if (duplicate) throw new AppError('Nama kategori sudah digunakan', 409);

  const category = await Category.create({
    name,
    description,
    created_by: actor.id,
    updated_by: actor.id
  });

  await activityLogService.log({
    user: actor._id,
    activityType: ACTIVITY.CATEGORY_CREATED,
    description: `Admin membuat kategori "${category.name}"`,
    metadata: { categoryId: category._id }
  });
  return category;
};

exports.update = async (id, { name, description }, actor) => {
  const category = await findActive(id);

  if (name && name !== category.name) {
    const duplicate = await Category.findOne({ name, archived: false, _id: { $ne: id } });
    if (duplicate) throw new AppError('Nama kategori sudah digunakan', 409);
    category.name = name;
  }
  if (description !== undefined) category.description = description;
  category.updated_by = actor.id;
  await category.save();

  await activityLogService.log({
    user: actor._id,
    activityType: ACTIVITY.CATEGORY_UPDATED,
    description: `Admin memperbarui kategori "${category.name}"`,
    metadata: { categoryId: category._id }
  });
  return category;
};

// Soft delete: dokumen tidak dihapus, hanya archived = true
exports.remove = async (id, actor) => {
  const category = await findActive(id);

  const itemCount = await Item.countDocuments({ category: id, archived: false });
  if (itemCount > 0) {
    throw new AppError(`Kategori masih dipakai oleh ${itemCount} barang, tidak bisa dihapus`, 409);
  }

  category.archived = true;
  category.updated_by = actor.id;
  await category.save();

  await activityLogService.log({
    user: actor._id,
    activityType: ACTIVITY.CATEGORY_DELETED,
    description: `Admin menghapus (arsip) kategori "${category.name}"`,
    metadata: { categoryId: category._id }
  });
};
