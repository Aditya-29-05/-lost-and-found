const { Readable } = require('stream');
const cloudinary = require('../config/cloudinary');

/**
 * Extract Cloudinary public_id from a secure URL
 * Example URL: https://res.cloudinary.com/demo/image/upload/v1570979139/lost-and-found/items/sample.jpg
 * Returns: lost-and-found/items/sample
 */
const extractPublicId = (imageUrl) => {
  if (!imageUrl || typeof imageUrl !== 'string') return null;
  try {
    const urlParts = imageUrl.split('/upload/');
    if (urlParts.length < 2) return null;

    // Remove version tag (e.g. v1234567890/)
    const pathAfterUpload = urlParts[1].replace(/^v\d+\//, '');

    // Remove file extension
    const lastDotIndex = pathAfterUpload.lastIndexOf('.');
    if (lastDotIndex === -1) return pathAfterUpload;

    return pathAfterUpload.substring(0, lastDotIndex);
  } catch {
    return null;
  }
};

/**
 * Upload a single file buffer to Cloudinary using Node native stream
 * @param {Buffer} buffer - File buffer from multer memory storage
 * @param {string} filename - Original filename (optional)
 * @returns {Promise<string>} - Cloudinary secure URL
 */
const uploadToCloudinary = (buffer, filename = '') => {
  return new Promise((resolve, reject) => {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME ? process.env.CLOUDINARY_CLOUD_NAME.trim() : '';
    const apiKey = process.env.CLOUDINARY_API_KEY ? process.env.CLOUDINARY_API_KEY.trim() : '';
    const apiSecret = process.env.CLOUDINARY_API_SECRET ? process.env.CLOUDINARY_API_SECRET.trim() : '';

    // Check if Cloudinary credentials are provided and non-empty
    if (!cloudName || !apiKey || !apiSecret) {
      return reject(
        new Error(
          'Cloudinary is not configured. Please add your CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to server/.env (or submit the item without uploading photos).'
        )
      );
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'lost-and-found/items',
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp']
      },
      (error, result) => {
        if (error) {
          console.error('Cloudinary upload stream error:', error.message || error);
          if (error.message && (error.message.includes('API key') || error.message.includes('api_key'))) {
            return reject(
              new Error('Invalid Cloudinary API Key. Please verify your Cloudinary credentials in server/.env.')
            );
          }
          return reject(error);
        }
        resolve(result.secure_url);
      }
    );

    const readableStream = new Readable();
    readableStream.push(buffer);
    readableStream.push(null);
    readableStream.pipe(uploadStream);
  });
};

/**
 * Delete an image from Cloudinary by its URL
 * @param {string} imageUrl - The full Cloudinary secure URL
 * @returns {Promise<boolean>}
 */
const deleteFromCloudinary = async (imageUrl) => {
  try {
    if (
      !process.env.CLOUDINARY_CLOUD_NAME ||
      !process.env.CLOUDINARY_API_KEY ||
      !process.env.CLOUDINARY_API_SECRET
    ) {
      return false;
    }

    const publicId = extractPublicId(imageUrl);
    if (!publicId) return false;

    const result = await cloudinary.uploader.destroy(publicId);
    return result.result === 'ok';
  } catch (error) {
    console.error('Cloudinary delete error (safe-handled):', error.message || error);
    return false;
  }
};

module.exports = {
  uploadToCloudinary,
  deleteFromCloudinary,
  extractPublicId
};
