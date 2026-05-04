const speakeasy = require("speakeasy");
const User = require("../models/User");
const bcrypt = require("bcrypt");
const generateToken = require("../utils/generateToken");

// LOGOUT
exports.logout = (req, res) => {
  res.cookie("token", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    expires: new Date(0),
    sameSite: "strict"
  });

  res.json({ msg: "Logged out successfully" });
};

// SETUP 2FA
exports.setup2FA = async (req, res) => {
  const secret = speakeasy.generateSecret({ length: 20 });

  // Save secret to user
  await User.findByIdAndUpdate(req.user.id, { secret: secret.base32 });

  res.json({
    base32: secret.base32,
    otpauth_url: secret.otpauth_url
  });
};

// VERIFY 2FA
exports.verify2FA = async (req, res) => {
  const { token } = req.body;

  const user = await User.findById(req.user.id);
  if (!user.secret) {
    return res.status(400).json({ msg: "2FA not set up" });
  }

  const verified = speakeasy.totp.verify({
    secret: user.secret,
    encoding: "base32",
    token
  });

  if (!verified) {
    return res.status(400).json({ msg: "Invalid token" });
  }

  res.json({ msg: "2FA verified" });
};

// REGISTER
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check duplicate
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ msg: "User exists" });
    }

    // Hash password
    const hashed = await bcrypt.hash(password, 10);

    // ✅ DEFINE USER PROPERLY
    const user = await User.create({
      name,
      email,
      password: hashed
    });

    // ✅ SAFE RESPONSE (NO PASSWORD)
    res.json({
      msg: "User registered",
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });

  } catch (err) {
    res.status(500).json({ msg: "Server error" });
  }
};

// LOGIN
exports.login = async (req, res) => {
  try {
    const { email, password, token } = req.body;

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ msg: "Invalid credentials" });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ msg: "Invalid credentials" });
    }

    // If 2FA is set up, verify token
    if (user.secret) {
      if (!token) {
        return res.status(400).json({ msg: "2FA token required" });
      }
      const verified = speakeasy.totp.verify({
        secret: user.secret,
        encoding: "base32",
        token
      });
      if (!verified) {
        return res.status(400).json({ msg: "Invalid 2FA token" });
      }
    }

    // Generate token
    const jwtToken = generateToken(user._id);

    // Set cookie
    res.cookie("token", jwtToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 60 * 60 * 1000
    });

    res.json({ msg: "Login success" });

  } catch (err) {
    res.status(500).json({ msg: "Server error" });
  }
};