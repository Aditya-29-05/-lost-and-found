const multer = require('multer');
const path = require('path');

// Configure in-memory storage so buffers can be streamed to Cloudinary
const storage = multer.memoryStorage();

// Allowed MIME types and extensions
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  
  if (ALLOWED_MIME_TYPES.includes(file.mimetype) && ALLOWED_EXTENSIONS.includes(ext)) {
    return cb(null, true);
  }
  
  const error = new Error('Only JPG, JPEG, PNG, and WEBP image files are allowed');
  error.code = 'INVALID_FILE_TYPE';
  return cb(error, false);
};

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5 MB per file
  },
  fileFilter
});

// Middleware wrapper that intercepts Multer errors and formats standard JSON responses
const handleUpload = (fieldName = 'images', maxCount = 5) => {
  const multerMiddleware = upload.array(fieldName, maxCount);

  return (req, res, next) => {
    multerMiddleware(req, res, (err) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            message: 'File too large. Maximum file size allowed is 5MB per image'
          });
        }
        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
          return res.status(400).json({
            success: false,
            message: `Too many files uploaded. Maximum allowed is ${maxCount} images`
          });
        }
        if (err.code === 'INVALID_FILE_TYPE' || err.message.includes('Only JPG, JPEG, PNG')) {
          return res.status(400).json({
            success: false,
            message: err.message || 'Invalid file type. Only JPG, JPEG, PNG, and WEBP files are allowed'
          });
        }
        return res.status(400).json({
          success: false,
          message: err.message || 'Error processing uploaded files'
        });
      }
      next();
    });
  };
};

module.exports = {
  upload,
  handleUpload
};
