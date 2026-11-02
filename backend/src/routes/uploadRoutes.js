const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { verifyAuth } = require('../middleware/auth');

router.use(verifyAuth);

/**
 * POST /api/v1/uploads/photo
 * Upload a single inspection photograph
 */
router.post('/photo', upload.single('photo'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No photo file was attached. Please select an image.',
    });
  }

  // Generate public URL accessible by both Web and Mobile apps
  const host = req.get('host');
  const protocol = req.protocol;
  const photoUrl = `${protocol}://${host}/uploads/${req.file.filename}`;

  return res.status(201).json({
    success: true,
    message: 'Photo uploaded successfully.',
    url: photoUrl,
    filename: req.file.filename,
    size: req.file.size,
    mimetype: req.file.mimetype,
  });
});

/**
 * POST /api/v1/uploads/photos
 * Upload multiple inspection photographs in a single batch
 */
router.post('/photos', upload.array('photos', 10), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'No photo files were attached. Please select images.',
    });
  }

  const host = req.get('host');
  const protocol = req.protocol;

  const uploadedFiles = req.files.map((file) => ({
    url: `${protocol}://${host}/uploads/${file.filename}`,
    filename: file.filename,
    size: file.size,
    mimetype: file.mimetype,
  }));

  return res.status(201).json({
    success: true,
    message: `${uploadedFiles.length} photos uploaded successfully.`,
    files: uploadedFiles,
    urls: uploadedFiles.map((f) => f.url),
  });
});

module.exports = router;
