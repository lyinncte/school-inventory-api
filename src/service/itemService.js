const Item = require('../model/Item');
const Category = require('../model/Category');
const AppError = require('../util/AppError');
const ACTIVITY = require('../util/activityTypes');
const activityLogService = require('./activityLogService');

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Nama parameter sort (camelCase) -> nama field di database
const SORT_FIELDS = {
  name: 'name',
  stock: 'stock',
  condition: 'condition',
  createdAt: 'created_at',
  updatedAt: 'updated_at'
};

const buildSort = (sortParam) => {
  const fields = (sortParam || '-createdAt').split(',');
  const sort = {};
  fields.forEach((raw) => {
    const desc = raw.startsWith('-');
    const key = SORT_FIELDS[desc ? raw.slice(1) : raw];
    if (key) sort[key] = desc ? -1 : 1;
  });
  return Object.keys(sort).length ? sort : { created_at: -1 };
};

const ensureCategory = async (categoryId) => {
  const category = await Category.findOne({ _id: categoryId, archived: false });
  if (!category) throw new AppError('Kategori tidak ditemukan', 404);
  return category;
};

const findActive = async (id) => {
  const item = await Item.findOne({ _id: id, archived: false }).populate('category', 'name');
  if (!item) throw new AppError('Barang tidak ditemukan', 404);
  return item;
};

exports.getAll = async (query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);

  const filter = { archived: false };
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ name: regex }, { description: regex }];
  }
  if (query.category) filter.category = query.category;
  if (query.condition) filter.condition = query.condition;

  const [items, totalItems] = await Promise.all([
    Item.find(filter)
      .populate('category', 'name')
      .sort(buildSort(query.sort))
      .skip((page - 1) * limit)
      .limit(limit),
    Item.countDocuments(filter)
  ]);

  return {
    items,
    pagination: { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) }
  };
};

exports.getById = (id) => findActive(id);

exports.create = async (data, actor) => {
  await ensureCategory(data.category);

  const created = await Item.create({
    name: data.name,
    description: data.description,
    stock: data.stock,
    condition: data.condition,
    imageUrl: data.imageUrl,
    category: data.category,
    created_by: actor.id,
    updated_by: actor.id
  });

  await activityLogService.log({
    user: actor._id,
    activityType: ACTIVITY.ITEM_CREATED,
    description: `Admin menambahkan barang "${created.name}"`,
    metadata: { itemId: created._id }
  });
  return findActive(created._id);
};

exports.update = async (id, data, actor) => {
  const item = await findActive(id);

  if (data.category) await ensureCategory(data.category);

  // Hanya field berikut yang boleh diubah lewat API (mencegah mass assignment)
  ['name', 'description', 'stock', 'condition', 'imageUrl', 'category'].forEach((field) => {
    if (data[field] !== undefined) item[field] = data[field];
  });
  item.updated_by = actor.id;
  await item.save();

  await activityLogService.log({
    user: actor._id,
    activityType: ACTIVITY.ITEM_UPDATED,
    description: `Admin memperbarui barang "${item.name}"`,
    metadata: { itemId: item._id }
  });
  return findActive(id);
};

// Soft delete
exports.remove = async (id, actor) => {
  const item = await findActive(id);
  item.archived = true;
  item.updated_by = actor.id;
  await item.save();

  await activityLogService.log({
    user: actor._id,
    activityType: ACTIVITY.ITEM_DELETED,
    description: `Admin menghapus (arsip) barang "${item.name}"`,
    metadata: { itemId: item._id }
  });
};
