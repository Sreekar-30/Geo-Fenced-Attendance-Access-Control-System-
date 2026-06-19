const ExcelJS = require('exceljs');
const User = require('../models/User');

const {
  extractClientIP,
  normalizeIP,
  isWithinRadius
} = require('../utils/locationUtils');


// ================= REGISTER =================
const register = async (req, res) => {
  try {
    const { email, password, allowedLocation } = req.body;

    if (!email || !password || !allowedLocation) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required: email, password, allowedLocation',
      });
    }

    const { latitude, longitude } = allowedLocation;

    if (latitude == null || longitude == null) {
      return res.status(400).json({
        success: false,
        message: 'allowedLocation must include latitude and longitude',
      });
    }

    const clientIP = normalizeIP(extractClientIP(req));

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Email already registered.',
      });
    }

    // ❌ REMOVE manual hashing (handled in model)
    const user = await User.create({
      email,
      password,
      allowedIP: clientIP,
      allowedLocation: {
        latitude,
        longitude,
        radius: 100 // 🔥 strict 100 meters
      },
    });

    return res.status(201).json({
      success: true,
      message: 'User registered successfully.',
      user: {
        email: user.email,
        allowedIP: user.allowedIP,
        allowedLocation: user.allowedLocation,
      },
    });

  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({
      success: false,
      message: 'Registration failed.',
    });
  }
};


// ================= LOGIN =================
const login = async (req, res) => {
  try {
    const { email, password, latitude, longitude } = req.body;

    if (!email || !password || latitude == null || longitude == null) {
      return res.status(400).json({
        success: false,
        message: 'Email, password, latitude, longitude required',
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found',
      });
    }

    // 🔐 Password check (using model method)
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid password',
      });
    }

    const clientIP = normalizeIP(extractClientIP(req));

    // 🌐 IP CHECK
 
    // 📍 LOCATION CHECK (WITH DEBUG)
    console.log("Saved Location:", user.allowedLocation);
    console.log("Login Location:", latitude, longitude);

    const withinRange = isWithinRadius(
      Number(latitude),
      Number(longitude),
      Number(user.allowedLocation.latitude),
      Number(user.allowedLocation.longitude),
      Number(user.allowedLocation.radius)
    );

    console.log("Within Range:", withinRange);

    if (!withinRange) {
      return res.status(403).json({
        success: false,
        message: 'Location outside allowed radius',
      });
    }

    return res.json({
      success: true,
      message: 'Login successful',
    });

  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({
      success: false,
      message: 'Login failed',
    });
  }
};


// ================= PROTECTED =================
const getProtected = async (req, res) => {
  res.json({
    success: true,
    message: 'You accessed protected route 🎯'
  });
};


// ================= LOGOUT =================
const logout = async (req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully'
  });
};


// ================= EXPORTS =================

const exportUsers = async (req, res) => {
  try {
    const users = await User.find();

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Users');

    // Columns
    worksheet.columns = [
      { header: 'Email', key: 'email', width: 30 },
      { header: 'IP Address', key: 'ip', width: 20 },
      { header: 'Latitude', key: 'lat', width: 15 },
      { header: 'Longitude', key: 'long', width: 15 },
      { header: 'Radius', key: 'radius', width: 10 },
    ];

    // Add data
    users.forEach(user => {
      worksheet.addRow({
        email: user.email,
        ip: user.allowedIP,
        lat: user.allowedLocation.latitude,
        long: user.allowedLocation.longitude,
        radius: user.allowedLocation.radius,
      });
    });

    // Download response
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );

    res.setHeader(
      'Content-Disposition',
      'attachment; filename=users.xlsx'
    );

    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Export failed' });
  }
};

module.exports = {
  register,
  login,
  getProtected,
  logout,
  exportUsers
};