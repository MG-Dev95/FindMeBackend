const mongoose = require("mongoose");
const { Schema } = mongoose;

const activitySchema = new Schema({
  kategorie: { type: String, required: true },
  ort: { type: String, required: true },
  personen: { type: Number, required: true, min: 1 },
  beschreibung: { type: String, required: true },
  available: { type: Boolean, default: true },
  creator: { type: Schema.Types.ObjectId, ref: "user", index: true },
  participants: [{ type: Schema.Types.ObjectId, ref: "user" }],
  excludedUsers: [{ type: Schema.Types.ObjectId, ref: "user" }]
}, { timestamps: true });

module.exports = mongoose.model("Activity", activitySchema);
