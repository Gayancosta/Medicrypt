const fileService = require("../services/fileService");
const CryptoJS = require("crypto-js");

// Upload file: patient uploads own file
exports.uploadFile = async (req, res) => {
  try {
    const filename = req.headers["x-filename"];
    if (!filename || !req.body)
      return res.status(400).json({ error: "Missing filename or file data" });

    const result = await fileService.uploadFile(filename, req.body);

    // Wrap AES key with patient address before storing in blockchain
    const patientAddress = req.headers["x-patient-address"];
    if (!patientAddress)
      return res.status(400).json({ error: "Missing patient address" });

    const wrappedKey = CryptoJS.AES.encrypt(
      result.aesKey,
      patientAddress
    ).toString();

    res.json({
      storjPath: result.storjPath,
      wrappedKey, // store in blockchain
      algorithm: result.algorithm,
    });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({ error: "Upload failed" });
  }
};

// Retrieve file
exports.retrieveFile = async (req, res) => {
  try {
    const { filename } = req.params;
    const wrappedKey = req.headers["x-wrapped-key"];
    const patientAddress = req.headers["x-patient-address"];

    if (!filename) return res.status(400).json({ error: "Missing filename" });
    if (!wrappedKey)
      return res.status(400).json({ error: "Missing wrapped AES key" });
    if (!patientAddress)
      return res.status(400).json({ error: "Missing patient address" });

    // 🔹 unwrap AES key
    const bytes = CryptoJS.AES.decrypt(wrappedKey, patientAddress);
    const aesKey = bytes.toString(CryptoJS.enc.Utf8); // <-- get the original string
    // <-- exact 32-byte key in hex

    if (!aesKey || aesKey.length !== 64) {
      // 64 hex chars = 32 bytes
      throw new Error("Invalid unwrapped AES key length");
    }

    // 🔹 retrieve and decrypt file
    const { buffer } = await fileService.retrieveFile(filename, aesKey);

    res.setHeader("Content-Disposition", `inline; filename="${filename}"`);
    res.setHeader("Content-Type", "application/octet-stream");
    res.send(buffer);
  } catch (error) {
    console.error("Retrieve error:", error);
    res.status(500).json({ error: "File retrieval failed" });
  }
};
