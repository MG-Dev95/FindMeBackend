const mongoose = require("mongoose");
const Activity = require("../models/Activity");

const isId = (id) => mongoose.isValidObjectId(id);
const publicActivity = (query) => query
  .populate("creator", "firstName")
  .populate("participants", "firstName");

const readActivity = async (id) => publicActivity(Activity.findById(id));
const isOwner = (activity, userId) =>
  activity.creator && String(activity.creator) === String(userId);

const handleError = (res, error) => {
  console.error(error);
  return res.status(500).json({ message: "Interner Serverfehler." });
};

exports.getCurrentUser = (req, res) => res.status(200).json({ userId: req.userId });

exports.getAllActivitys = async (req, res) => {
  try {
    const activitys = await publicActivity(Activity.find().sort({ createdAt: -1 }));
    return res.json({ activitys });
  } catch (error) { return handleError(res, error); }
};

exports.getById = async (req, res) => {
  if (!isId(req.params.id)) return res.status(400).json({ message: "Ungueltige ID." });
  try {
    const activity = await readActivity(req.params.id);
    if (!activity) return res.status(404).json({ message: "Aktivitaet nicht gefunden." });
    return res.json({ activity });
  } catch (error) { return handleError(res, error); }
};

exports.addActivity = async (req, res) => {
  const { kategorie, ort, personen, beschreibung, available } = req.body;
  if (![kategorie, ort, beschreibung].every(v => typeof v === "string" && v.trim()) ||
      !Number.isInteger(personen) || personen < 1) {
    return res.status(400).json({ message: "Bitte gueltige Aktivitaetsdaten eingeben." });
  }
  try {
    const created = await Activity.create({
      kategorie: kategorie.trim(), ort: ort.trim(), personen,
      beschreibung: beschreibung.trim(), available: available !== false,
      creator: req.userId, participants: [], excludedUsers: []
    });
    return res.status(201).json({ activity: await readActivity(created._id) });
  } catch (error) { return handleError(res, error); }
};

exports.updateActivity = async (req, res) => {
  if (!isId(req.params.id)) return res.status(400).json({ message: "Ungueltige ID." });
  const { kategorie, ort, personen, beschreibung, available } = req.body;
  if (![kategorie, ort, beschreibung].every(v => typeof v === "string" && v.trim()) ||
      !Number.isInteger(personen) || personen < 1 || typeof available !== "boolean") {
    return res.status(400).json({ message: "Bitte gueltige Aktivitaetsdaten eingeben." });
  }
  try {
    // Atomic owner + capacity check; never overwrite participants or creator.
    const activity = await Activity.findOneAndUpdate({
      _id: req.params.id, creator: req.userId,
      $expr: { $lte: [{ $size: { $ifNull: ["$participants", []] } }, personen] }
    }, { $set: {
      kategorie: kategorie.trim(), ort: ort.trim(), personen,
      beschreibung: beschreibung.trim(), available
    } }, { new: true, runValidators: true });
    if (!activity) return res.status(403).json({
      message: "Nicht berechtigt oder weniger Plaetze als bestehende Teilnehmer."
    });
    return res.json({ activity: await readActivity(activity._id) });
  } catch (error) { return handleError(res, error); }
};

exports.deleteActivity = async (req, res) => {
  if (!isId(req.params.id)) return res.status(400).json({ message: "Ungueltige ID." });
  try {
    const activity = await Activity.findOneAndDelete({ _id: req.params.id, creator: req.userId });
    if (!activity) return res.status(403).json({ message: "Nur der Ersteller darf loeschen." });
    return res.json({ message: "Aktivitaet geloescht." });
  } catch (error) { return handleError(res, error); }
};

exports.joinActivity = async (req, res) => {
  if (!isId(req.params.id)) return res.status(400).json({ message: "Ungueltige ID." });
  try {
    // Single atomic update prevents overbooking and duplicate joins under concurrent requests.
    const activity = await Activity.findOneAndUpdate({
      _id: req.params.id, available: true,
      creator: { $ne: req.userId },
      participants: { $ne: req.userId },
      excludedUsers: { $ne: req.userId },
      $expr: { $lt: [{ $size: { $ifNull: ["$participants", []] } }, "$personen"] }
    }, { $addToSet: { participants: req.userId } }, { new: true });
    if (activity) return res.json({ activity: await readActivity(activity._id) });

    const existing = await Activity.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Aktivitaet nicht gefunden." });
    if (isOwner(existing, req.userId)) return res.status(409).json({ message: "Du organisierst diese Aktivitaet bereits." });
    if (existing.participants.some(id => String(id) === req.userId))
      return res.status(409).json({ message: "Du nimmst bereits teil." });
    if (existing.excludedUsers.some(id => String(id) === req.userId))
      return res.status(403).json({ message: "Du wurdest von dieser Aktivitaet ausgeschlossen." });
    return res.status(409).json({ message: "Aktivitaet geschlossen oder ausgebucht." });
  } catch (error) { return handleError(res, error); }
};

exports.leaveActivity = async (req, res) => {
  if (!isId(req.params.id)) return res.status(400).json({ message: "Ungueltige ID." });
  try {
    const activity = await Activity.findOneAndUpdate({
      _id: req.params.id, participants: req.userId
    }, { $pull: { participants: req.userId } }, { new: true });
    if (!activity) return res.status(404).json({ message: "Keine aktive Teilnahme gefunden." });
    return res.json({ activity: await readActivity(activity._id) });
  } catch (error) { return handleError(res, error); }
};

exports.removeParticipant = async (req, res) => {
  if (!isId(req.params.id) || !isId(req.params.userId))
    return res.status(400).json({ message: "Ungueltige ID." });
  try {
    // Only creator can remove; exclusion prevents immediate rejoining.
    const activity = await Activity.findOneAndUpdate({
      _id: req.params.id, creator: req.userId, participants: req.params.userId
    }, {
      $pull: { participants: req.params.userId },
      $addToSet: { excludedUsers: req.params.userId }
    }, { new: true });
    if (!activity) return res.status(403).json({
      message: "Nicht berechtigt oder Person ist kein Teilnehmer."
    });
    return res.json({ activity: await readActivity(activity._id) });
  } catch (error) { return handleError(res, error); }
};
