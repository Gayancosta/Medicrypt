const express = require("express");
const router = express.Router();

// In-memory store (replace with DB later)
const accessRequests = [];

// Create new access request
router.post("/", (req, res) => {
  const { patientAddress, storjPath, requester } = req.body;

  if (!patientAddress || !storjPath || !requester) {
    return res.status(400).json({ message: "Missing parameters" });
  }

  // Prevent duplicate requests
  const exists = accessRequests.find(
    (req) =>
      req.patientAddress === patientAddress &&
      req.storjPath === storjPath &&
      req.requester === requester
  );

  if (exists) {
    return res.status(409).json({ message: "Request already exists" });
  }

  accessRequests.push({ patientAddress, storjPath, requester });

  console.log("New access request:", { patientAddress, storjPath, requester });

  res.json({ message: "Access request submitted" });
});

// Get all requests for a patient
router.get("/:patientAddress", (req, res) => {
  const { patientAddress } = req.params;

  const patientRequests = accessRequests.filter(
    (req) => req.patientAddress === patientAddress
  );

  res.json(patientRequests);
});

// Delete (approve/reject) a request
router.delete("/", (req, res) => {
  const { patientAddress, storjPath, requester } = req.body;

  const index = accessRequests.findIndex(
    (req) =>
      req.patientAddress === patientAddress &&
      req.storjPath === storjPath &&
      req.requester === requester
  );

  if (index === -1) {
    return res.status(404).json({ message: "Request not found" });
  }

  accessRequests.splice(index, 1);

  res.json({ message: "Request removed" });
});

module.exports = router;
