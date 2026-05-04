const express = require("express");
const { check, validationResult } = require("express-validator");
const router = express.Router();

const { register, login, logout, setup2FA, verify2FA } = require("../controllers/authController");
const auth = require("../middleware/authMiddleware");

// Validation middleware
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

// REGISTER
router.post("/register", [
  check("name").notEmpty(),
  check("email").isEmail(),
  check("password")
    .isLength({ min: 6 })
    .matches(/[A-Z]/)
    .matches(/[0-9]/)
], validate, register);

// LOGIN
router.post("/login", [
  check("email").isEmail(),
  check("password").exists()
], validate, login);

// LOGOUT
router.post("/logout", auth, logout);

// SETUP 2FA
router.post("/setup-2fa", auth, setup2FA);

// VERIFY 2FA
router.post("/verify-2fa", auth, [
  check("token").exists()
], validate, verify2FA);

module.exports = router;