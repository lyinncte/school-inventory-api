const activityLogService = require('../service/activityLogService');
const catchAsync = require('../util/catchAsync');

const send = (res, { logs, pagination }) =>
  res.status(200).json({ status: 'success', results: logs.length, pagination, data: { logs } });

exports.getAll = catchAsync(async (req, res) => {
  send(res, await activityLogService.list(req.query));
});

exports.getMine = catchAsync(async (req, res) => {
  send(res, await activityLogService.list(req.query, req.user._id));
});
