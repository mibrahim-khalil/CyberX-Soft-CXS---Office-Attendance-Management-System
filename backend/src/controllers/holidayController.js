import Holiday from '../models/Holiday.js';
import { asyncHandler } from '../middleware/errorHandler.js';

// GET /api/holidays
export const listHolidays = asyncHandler(async (req, res) => {
  const { year } = req.query;
  const filter = {};
  if (year) {
    filter.dateOnly = { $regex: `^${year}` };
  }
  const holidays = await Holiday.find(filter).sort({ dateOnly: 1 });
  res.json({ success: true, count: holidays.length, data: holidays });
});

// POST /api/holidays
export const createHoliday = asyncHandler(async (req, res) => {
  const { title, dateOnly, description } = req.body;

  if (!title || !dateOnly) {
    return res.status(400).json({ success: false, message: 'Title and dateOnly (YYYY-MM-DD) are required' });
  }

  const existing = await Holiday.findOne({ dateOnly });
  if (existing) {
    existing.title = title;
    if (description !== undefined) existing.description = description;
    await existing.save();
    return res.json({ success: true, message: 'Holiday updated successfully', data: existing });
  }

  const holiday = await Holiday.create({
    title,
    dateOnly,
    description: description || '',
    createdBy: req.user?._id,
  });

  res.status(201).json({ success: true, message: 'Holiday created successfully', data: holiday });
});

// DELETE /api/holidays/:id
export const deleteHoliday = asyncHandler(async (req, res) => {
  const holiday = await Holiday.findById(req.params.id);
  if (!holiday) {
    return res.status(404).json({ success: false, message: 'Holiday not found' });
  }
  await holiday.deleteOne();
  res.json({ success: true, message: 'Holiday removed successfully' });
});