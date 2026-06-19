const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema({
  email: String,
  date: String,
  punchIn: String,
  punchOut: String,
  distance: Number // 🔥 NEW FIELD
});

module.exports = mongoose.model("Attendance", attendanceSchema);