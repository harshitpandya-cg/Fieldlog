const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { loginSchema, registerInspectorSchema } = require('../validators/authValidator');

// Helper to generate JWT token
function generateToken(user) {
  const secret = process.env.JWT_SECRET || 'fieldlog_super_secret_jwt_key_2026_production_grade';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign(
    {
      id: user._id,
      email: user.email,
      role: user.role,
      name: user.name,
    },
    secret,
    { expiresIn }
  );
}

/**
 * POST /api/v1/auth/login
 * Authenticate Supervisor or Inspector
 */
async function login(req, res, next) {
  try {
    const validatedData = loginSchema.parse(req.body);

    const user = await User.findOne({ email: validatedData.email }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'No account found with this email address. Please check your credentials.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact your field operations supervisor.',
      });
    }

    const isMatch = await user.comparePassword(validatedData.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect password. Please verify and try again.',
      });
    }

    const token = generateToken(user);

    // Return user object without password
    const userJson = user.toJSON();

    return res.status(200).json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      token,
      user: userJson,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/auth/register-inspector
 * Accessible only to Supervisors: Register a new inspector account
 */
async function registerInspector(req, res, next) {
  try {
    const validatedData = registerInspectorSchema.parse(req.body);

    const existingUser = await User.findOne({ email: validatedData.email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: `An account with email ${validatedData.email} already exists.`,
      });
    }

    const newInspector = new User({
      name: validatedData.name,
      email: validatedData.email,
      passwordHash: validatedData.password, // Pre-save hook hashes it
      phone: validatedData.phone || '',
      department: validatedData.department || 'Infrastructure Operations',
      role: 'inspector',
      isActive: true,
    });

    await newInspector.save();

    return res.status(201).json({
      success: true,
      message: `Inspector ${newInspector.name} registered successfully.`,
      inspector: newInspector.toJSON(),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/auth/me
 * Get current authenticated user profile
 */
async function getMe(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User profile not found.',
      });
    }

    return res.status(200).json({
      success: true,
      user: user.toJSON(),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/auth/logout
 */
async function logout(req, res) {
  return res.status(200).json({
    success: true,
    message: 'You have been safely signed out. Your offline local inspections remain safe on this device.',
  });
}

module.exports = {
  login,
  registerInspector,
  getMe,
  logout,
};
