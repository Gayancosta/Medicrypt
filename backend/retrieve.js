const { GetObjectCommand } = require("@aws-sdk/client-s3");
const crypto = require("crypto");
const s3Client = require("./s3Client");

const bucketName = "medicrypt";

// 🔹 Decrypt with AES-256-CBC using IV from buffer
function decrypt(buffer, keyHex) {
  const key = Buffer.from(keyHex, "hex"); // 32 bytes key
  const iv = buffer.slice(0, 16); // first 16 bytes = IV
  const encrypted = buffer.slice(16); // rest = ciphertext

  const decipher = crypto.createDecipheriv("aes-256-cbc", key, iv);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
}

async function retrieveFile(req, res) {
  try {
    const { filename } = req.params;
    const aesKey = req.headers["x-aes-key"]; // client must supply correct AES key

    if (!filename) {
      return res.status(400).json({ error: "Missing filename" });
    }
    if (!aesKey) {
      return res.status(400).json({ error: "Missing AES key" });
    }

    // 🔹 Fetch encrypted file (includes IV at start) with metadata
    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: filename,
    });
    const data = await s3Client.send(command);

    // S3 metadata contains category if it was set during upload
    const category = data.Metadata?.category || "Uncategorized";

    const encryptedBuffer = Buffer.from(await data.Body.transformToByteArray());

    // 🔹 Decrypt file
    const decryptedBuffer = decrypt(encryptedBuffer, aesKey);

    // Instead of streaming raw file, return JSON with category + file in base64
    res.json({
      filename,
      category,
      file: decryptedBuffer.toString("base64"), // client converts back to Blob
    });
  } catch (error) {
    console.error("Retrieve file error:", error);
    res.status(500).json({ error: "File retrieval failed" });
  }
}

module.exports = { retrieveFile };
