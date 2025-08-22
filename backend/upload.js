async function uploadFile(req, res) {
  try {
    const filename = req.headers["x-filename"];
    const category = req.headers["x-category"]; // ✅ new
    if (!filename || !req.body || !category) {
      return res
        .status(400)
        .json({ error: "Missing filename, category, or file data" });
    }

    const aesKey = crypto.randomBytes(32).toString("hex");
    const encryptedBuffer = encrypt(req.body, aesKey);

    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: filename,
      Body: encryptedBuffer,
      ContentType: "application/octet-stream",
      Metadata: { category }, // ✅ store category in S3 metadata
    });

    await s3Client.send(command);

    res.json({
      storjPath: `s3://${bucketName}/${filename}`,
      aesKey,
      category, // ✅ return category too
    });
  } catch (error) {
    console.error("Upload file error:", error);
    res.status(500).json({ error: "Upload failed" });
  }
}

module.exports={uploadFile}