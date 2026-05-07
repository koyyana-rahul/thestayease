const multer = require("multer");
const { fromBuffer } = require("file-type");
const ApiError = require("../utils/apiError");

const storage = multer.memoryStorage();

function makeUpload(maxMb) {
  return multer({
    storage,
    limits: {
      fileSize: maxMb * 1024 * 1024,
    },
  });
}

function makeMulterErrorHandler(maxMb) {
  return (err, req, res, next) => {
    if (err && err.code === "LIMIT_FILE_SIZE") {
      return next(new ApiError(`File too large (max ${maxMb}MB)`, 400));
    }
    return next(err);
  };
}

function createFileTypeValidator({ allowedMime, maxMb }) {
  return async (req, res, next) => {
    try {
      if (!req.file) {
        return next(
          new ApiError("Validation failed", 400, [
            { field: "file", message: "No file uploaded" },
          ]),
        );
      }

      if (req.file.size > maxMb * 1024 * 1024) {
        return next(new ApiError(`File too large (max ${maxMb}MB)`, 400));
      }

      const detected = await fromBuffer(req.file.buffer);
      if (!detected || !allowedMime.includes(detected.mime)) {
        return next(new ApiError("Invalid file type", 400));
      }

      req.file.detectedMime = detected.mime;
      req.file.detectedExt = detected.ext;
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

const uploadAvatar = makeUpload(2);
const avatarErrorHandler = makeMulterErrorHandler(2);
const validateAvatarFile = createFileTypeValidator({
  allowedMime: ["image/jpeg", "image/png", "image/webp"],
  maxMb: 2,
});

const uploadDocument = makeUpload(5);
const documentErrorHandler = makeMulterErrorHandler(5);
const validateDocumentFile = createFileTypeValidator({
  allowedMime: ["image/jpeg", "image/png", "application/pdf"],
  maxMb: 5,
});

module.exports = {
  uploadAvatar,
  uploadDocument,
  validateAvatarFile,
  validateDocumentFile,
  avatarErrorHandler,
  documentErrorHandler,
};
