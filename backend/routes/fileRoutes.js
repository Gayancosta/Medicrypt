const express = require("express");
const router = express.Router();
const fileController = require("../controllers/fileController");

// File Upload
router.post(
  "/upload",
  express.raw({ limit: "55mb", type: "*/*" }),
  fileController.uploadFile
);

// File Retrieve
router.get("/retrieve/:filename", fileController.retrieveFile);

module.exports = router;
