import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { adminOnly, store } from "./store.js";
import { uploadImageToSupabase, uploadLogoToSupabase } from "../lib/db.js";
import { hasSupabase } from "../lib/supabase.js";

const memStorage = multer.memoryStorage();
const upload = multer({ storage: memStorage, limits: { fileSize: 10 * 1024 * 1024 } });

const LOCAL_IMAGES_DIR = path.resolve(process.cwd(), "public/images");

function ensureLocalDir() {
  if (!fs.existsSync(LOCAL_IMAGES_DIR)) {
    fs.mkdirSync(LOCAL_IMAGES_DIR, { recursive: true });
  }
}

function saveLocalFile(buffer: Buffer, fileName: string): string {
  ensureLocalDir();
  const filePath = path.join(LOCAL_IMAGES_DIR, fileName);
  fs.writeFileSync(filePath, buffer);
  return `/api/images/${fileName}`;
}

const router = Router();

// Serve locally-uploaded images
router.get("/images/:filename", (req, res) => {
  const filePath = path.join(LOCAL_IMAGES_DIR, req.params.filename);
  if (!fs.existsSync(filePath)) { res.status(404).json({ error: "Not found" }); return; }
  res.sendFile(filePath);
});

router.post("/upload", adminOnly, upload.single("image"), async (req, res) => {
  if (!req.file) { res.status(400).json({ error: "No file" }); return; }
  try {
    const ext = path.extname(req.file.originalname) || ".jpg";
    if (hasSupabase) {
      const url = await uploadImageToSupabase(req.file.buffer, ext, "menu");
      res.json({ url }); return;
    }
    // Local fallback
    const fileName = `upload-${Date.now()}${ext}`;
    const url = saveLocalFile(req.file.buffer, fileName);
    res.json({ url });
  } catch (err: any) {
    res.status(500).json({ error: err.message ?? "Upload failed" });
  }
});

router.post("/upload/logo", adminOnly, upload.single("image"), async (req, res) => {
  if (!req.file) { res.status(400).json({ error: "No file" }); return; }
  try {
    const ext = path.extname(req.file.originalname) || ".jpg";
    if (hasSupabase) {
      const url = await uploadLogoToSupabase(req.file.buffer, ext);
      store.settings.logo = url;
      res.json({ url }); return;
    }
    // Local fallback
    const fileName = `restaurant-logo${ext}`;
    const url = saveLocalFile(req.file.buffer, fileName);
    store.settings.logo = url;
    res.json({ url });
  } catch (err: any) {
    res.status(500).json({ error: err.message ?? "Upload failed" });
  }
});

export default router;
