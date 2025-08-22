const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");

const { uploadFile } = require("./upload");
const { retrieveFile } = require("./retrieve");
const accessRequestsRoute = require("./accessRequests");

const app = express();

app.use(cors());
app.use(bodyParser.json({ limit: "50mb" }));

app.post("/upload", express.raw({ limit: "55mb", type: "*/*" }), uploadFile);
app.get("/retrieve/:filename", retrieveFile);

app.use("/request-access", accessRequestsRoute);

app.listen(3000, () => console.log("Server running on http://localhost:3000"));
