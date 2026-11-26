const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { loginSchema, registerSchema, registerInspectorSchema } = require('../validators/authValidator');

// Helper to generate JWT token
function generateToken(user) {
  const secret = process.env.JWT_SECRET || 'fieldlog_super_secret_jwt_key_2026_production_grade';
  const expiresIn = process.env.JWT_EXPIRES_IN || '30d';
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
 * POST /api/v1/auth/register
 * Public registration for FieldLog users (defaults to inspector)
 * Uses bcrypt for password hashing and issues a JWT token for persistent session
 */
async function register(req, res, next) {
  try {
    const validatedData = registerSchema.parse(req.body);

    const existingUser = await User.findOne({ email: validatedData.email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        userExists: true,
        message: `An account with email ${validatedData.email} already exists. Please sign in instead.`,
      });
    }

    const newUser = new User({
      name: validatedData.name,
      email: validatedData.email.toLowerCase(),
      passwordHash: validatedData.password, // Pre-save hook hashes with bcrypt
      phone: validatedData.phone || '',
      department: validatedData.department || 'Infrastructure Operations',
      role: validatedData.role || 'inspector',
      isActive: true,
    });

    await newUser.save();

    const token = generateToken(newUser);

    return res.status(201).json({
      success: true,
      message: `Account created successfully! Welcome, ${newUser.name}.`,
      token,
      user: newUser.toJSON(),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/auth/login
 * Authenticate Supervisor or Inspector using bcrypt and issue JWT token
 */
async function login(req, res, next) {
  try {
    const validatedData = loginSchema.parse(req.body);

    const user = await User.findOne({ email: validatedData.email.toLowerCase() }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'No account found with this email address. Please register or check your credentials.',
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

    const existingUser = await User.findOne({ email: validatedData.email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: `An account with email ${validatedData.email} already exists.`,
      });
    }

    const newInspector = new User({
      name: validatedData.name,
      email: validatedData.email.toLowerCase(),
      passwordHash: validatedData.password, // Pre-save hook hashes it with bcrypt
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
 * POST /api/v1/auth/switch-role
 * Disallowed by enterprise RBAC security policy.
 * Operational roles are strictly bound to authorized administrative credentials.
 */
async function switchRole(req, res) {
  return res.status(403).json({
    success: false,
    message:
      'Role-Based Access Control (RBAC) policy violation: Operational roles are strictly bound to authorized organizational credentials and cannot be modified dynamically under the same account.',
  });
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
  register,
  login,
  registerInspector,
  getMe,
  switchRole,
  logout,
};
