const cloudinary = require("cloudinary").v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

async function uploadImage(buffer, options = {}) {
  const base64 = `data:${options.mimeType || "image/jpeg"};base64,${buffer.toString("base64")}`;
  const result = await cloudinary.uploader.upload(base64, {
    folder: options.folder || "stayease/avatars",
    resource_type: options.resourceType || "image",
    format: options.format,
    quality: options.quality,
    type: options.type,
    transformation: options.transformation,
  });
  return {
    url: result.secure_url,
    publicId: result.public_id,
  };
}

function private_download_url(publicId, format, options = {}) {
  const expiresAt = options.expires_at || Math.floor(Date.now() / 1000) + 3600;
  return cloudinary.utils.private_download_url(publicId, format, {
    ...options,
    expires_at: expiresAt,
  });
}

module.exports = { cloudinary, uploadImage, private_download_url };
