import multer from "multer";
import fs from "fs";
import path from "path";

const uploadDir = "/tmp/videotube-uploads";

fs.mkdirSync(uploadDir, {
  recursive: true,
});

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },

  filename: function (req, file, cb) {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}-${file.originalname}`;

    cb(null, uniqueName);
  },
});

export const upload = multer({
  storage,
});