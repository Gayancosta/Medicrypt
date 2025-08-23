const { PutObjectCommand, GetObjectCommand } = require("@aws-sdk/client-s3");
const crypto = require("crypto");
const s3Client = require("./s3Client");

const bucketName = process.env.STORJ_BUCKET || "medicrypt";

const MAGIC_GCM = Buffer.from("MCG1");
const GCM_IV_LEN = 12;
const GCM_TAG_LEN = 16;

// ---- Encryption ----
function encryptGCM(buffer, keyHex) {
  const key = Buffer.from(keyHex, "hex");
  if (key.length !== 32) throw new Error("AES key must be 32 bytes");

  const iv = crypto.randomBytes(GCM_IV_LEN);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

  const ciphertext = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return Buffer.concat([MAGIC_GCM, iv, ciphertext, authTag]);
}

function decryptGCM(buffer, keyHex) {
  if (buffer.length < MAGIC_GCM.length + GCM_IV_LEN + GCM_TAG_LEN + 1) {
    throw new Error("Malformed GCM payload");
  }
  const key = Buffer.from(keyHex, "hex");
  if (key.length !== 32) throw new Error("AES key must be 32 bytes");

  const ivStart = MAGIC_GCM.length;
  const ivEnd = ivStart + GCM_IV_LEN;
  const tagStart = buffer.length - GCM_TAG_LEN;

  const iv = buffer.slice(ivStart, ivEnd);
  const authTag = buffer.slice(tagStart);
  const ciphertext = buffer.slice(ivEnd, tagStart);

  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

// Legacy CBC for backward compatibility
function decryptLegacyCBC(buffer, keyHex) {
  if (buffer.length < 16 + 1) throw new Error("Malformed CBC payload");
  const key = Buffer.from(keyHex, "hex");
  if (key.length !== 32) throw new Error("AES key must be 32 bytes");

  const iv = buffer.slice(0, 16);
  const ciphertext = buffer.slice(16);

  const decipher = crypto.createDecipheriv("aes-256-cbc", key, iv);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

// ---- Public API ----
exports.uploadFile = async (filename, fileBuffer) => {
  // 32-byte AES key
  const aesKey = crypto.randomBytes(32).toString("hex");

  const encryptedBuffer = encryptGCM(fileBuffer, aesKey);

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: filename,
    Body: encryptedBuffer,
    ContentType: "application/octet-stream",
  });

  await s3Client.send(command);

  return {
    storjPath: `s3://${bucketName}/${filename}`,
    aesKey, // return hex key
    algorithm: "AES-256-GCM",
  };
};

exports.retrieveFile = async (filename, aesKey) => {
  const command = new GetObjectCommand({ Bucket: bucketName, Key: filename });
  const data = await s3Client.send(command);

  // Read into Buffer
  const stored = Buffer.from(await data.Body.transformToByteArray());

  // Detect if GCM or legacy CBC
  const hasGcmMagic =
    stored.length >= MAGIC_GCM.length &&
    stored.slice(0, MAGIC_GCM.length).equals(MAGIC_GCM);

  let decryptedBuffer;
  try {
    decryptedBuffer = hasGcmMagic
      ? decryptGCM(stored, aesKey)
      : decryptLegacyCBC(stored, aesKey);
  } catch (e) {
    // fallback: try prepending MAGIC_GCM for legacy GCM files
    if (!hasGcmMagic) {
      try {
        decryptedBuffer = decryptGCM(
          Buffer.concat([MAGIC_GCM, stored]),
          aesKey
        );
      } catch {
        throw e;
      }
    } else throw e;
  }

  return { buffer: decryptedBuffer };
};
