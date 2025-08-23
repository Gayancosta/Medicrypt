require("dotenv").config();
const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");

const fileRoutes = require("./routes/fileRoutes");

const app = express();

app.use(cors());
app.use(bodyParser.json({ limit: "50mb" }));

// Routes
app.use("/files", fileRoutes);

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log(`🚀 Server running at http://localhost:${PORT}`)
);
