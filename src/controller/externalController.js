const activityLogService = require('../service/activityLogService');
const catchAsync = require('../util/catchAsync');

exports.createActivity = catchAsync(async (req, res) => {
  const log = await activityLogService.createExternal(req.body);
  res.status(201).json({
    status: 'success',
    message: 'Activity log dari sistem eksternal berhasil dicatat',
    data: { log }
  });
});
