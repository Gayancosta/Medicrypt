// s3Client.js
const { S3Client } = require("@aws-sdk/client-s3");

const s3Client = new S3Client({
  region: "us-east-1",
  endpoint: "https://gateway.storjshare.io",
  credentials: {
    accessKeyId: "juwf4fggt4oao7egb34mzqv2q4dq",
    secretAccessKey: "j3ilvuomuklknzkyrg2d3qbjd7oadnimvlpzadwnwde77h2sxxmro",
  },
  forcePathStyle: true,
});

module.exports = s3Client;
