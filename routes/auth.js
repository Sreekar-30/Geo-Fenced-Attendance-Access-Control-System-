const Attendance = require('../models/Attendance');
const ExcelJS = require("exceljs");
const express = require("express");
const router = express.Router();

const { OFFICE_CONFIG } = require('../config/officeConfig');

const {
  extractClientIP,
  normalizeIP,
  isWithinRadius
} = require('../utils/locationUtils');


// ─── REGISTER ─────────────────────────────────
router.post("/register", async (req, res) => {
  const { email, password, allowedLocation } = req.body;

  if (!email || !password || !allowedLocation) {
    return res.status(400).json({
      success: false,
      message: "All fields are required"
    });
  }

  res.json({
    success: true,
    message: "User registered successfully"
  });
});


// ─── LOGIN ─────────────────────────────────
router.post("/login", async (req, res) => {
  try {
    const { email, password, latitude, longitude } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password required"
      });
    }

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: "Location required"
      });
    }

    const result = isWithinRadius(
      latitude,
      longitude,
      OFFICE_CONFIG.allowedLocation.latitude,
      OFFICE_CONFIG.allowedLocation.longitude,
      OFFICE_CONFIG.allowedRadius
    );

    const distance = result.distance;

    if (!result.within) {
      return res.status(403).json({
        success: false,
        message: "❌ Outside office location"
      });
    }

    res.json({
      success: true,
      message: "✅ Login successful",
      distance
    });

  } catch (err) {
    res.status(500).json({ success: false, message: "Server error" });
  }
});


// ─── PUNCH IN (WITH LOCATION CHECK) ───────────
router.post("/punch-in", async (req, res) => {
  try {
    const { email, distance, latitude, longitude } = req.body;

    const today = new Date().toISOString().split("T")[0];
    const time = new Date().toLocaleTimeString();

    // 🔥 Re-check location
    const result = isWithinRadius(
      latitude,
      longitude,
      OFFICE_CONFIG.allowedLocation.latitude,
      OFFICE_CONFIG.allowedLocation.longitude,
      OFFICE_CONFIG.allowedRadius
    );

    if (!result.within) {
      return res.json({ message: "❌ Not in office during punch in" });
    }

    const existing = await Attendance.findOne({ email, date: today });

    if (existing) {
      return res.json({ message: "⚠️ Already punched in today" });
    }

    await Attendance.create({
      email,
      date: today,
      punchIn: time,
      distance
    });

    res.json({ message: "✅ Punch In recorded" });

  } catch {
    res.status(500).json({ message: "Error in punch in" });
  }
});


// ─── PUNCH OUT (SAFE) ─────────────────────────
// ─── PUNCH OUT (WITH WORKING HOURS) ───────────
console.log("🔥 NEW PUNCH OUT CODE RUNNING");
router.post("/punch-out", async (req, res) => {
  try {
    const { email } = req.body;

    const today = new Date().toISOString().split("T")[0];
    const now = new Date();

    const record = await Attendance.findOne({ email, date: today });

    // ❌ No punch-in
    if (!record) {
      return res.json({ message: "⚠️ Please punch in first" });
    }

    // ❌ Already punched out
    if (record.punchOut) {
      return res.json({ message: "⚠️ Already punched out" });
    }

    // 🔥 Convert punchIn string → Date
    const punchInTime = new Date(`${today} ${record.punchIn}`);

    // 🔥 Calculate working hours
    const diffMs = now - punchInTime;
    const hours = (diffMs / (1000 * 60 * 60)).toFixed(2);

    // ✅ Save values
    record.punchOut = now.toLocaleTimeString();
    record.workingHours = parseFloat(hours);

    await record.save();

    res.json({
      message: `✅ Punch Out recorded | Hours: ${hours}`
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error in punch out" });
  }
});

// ─── TODAY STATUS ─────────────────────────────
router.get("/today/:email", async (req, res) => {
  const today = new Date().toISOString().split("T")[0];

  const record = await Attendance.findOne({
    email: req.params.email,
    date: today
  });

  res.json(record || {});
});


// ─── ADMIN: ALL RECORDS ───────────────────────
router.get("/all", async (req, res) => {
  const data = await Attendance.find().sort({ date: -1 });
  res.json(data);
});


// ─── EXPORT EXCEL ─────────────────────────────
router.get("/export", async (req, res) => {
  try {
    const data = await Attendance.find();

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Attendance");

    sheet.columns = [
      { header: "Email", key: "email" },
      { header: "Date", key: "date" },
      { header: "Punch In", key: "punchIn" },
      { header: "Punch Out", key: "punchOut" },
      { header: "Distance (meters)", key: "distance" }
    ];

    data.forEach(row => sheet.addRow(row));

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.setHeader(
      "Content-Disposition",
      "attachment; filename=attendance.xlsx"
    );

    await workbook.xlsx.write(res);
    res.end();

  } catch {
    res.status(500).json({ message: "Error exporting file" });
  }
});


module.exports = router;