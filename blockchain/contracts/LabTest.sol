// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract LabTest {
    address public owner;

    constructor() {
        owner = msg.sender;
    }

    struct LabTestRequest {
        uint256 id;
        address patient;
        address doctor;
        address lab;
        string details;
        uint256 fee;
        bool isFeeSet;
        bool isPaid;
        string storjPath;
        bool resultUploaded;
        bool isRecommendedByDoctor;
        bool started;
        bool rejected;
    }

    uint256 public requestCounter;
    mapping(uint256 => LabTestRequest) public requests;
    mapping(address => uint256[]) public patientToRequests;
    mapping(address => uint256[]) public labToRequests;

    // --- Doctor Recommendations ---
    struct Recommendation {
        address doctor;
        address patient;
        string details;
        uint256 timestamp;
        bool fulfilled;
        string status; // "pending" or "requested"
    }

    Recommendation[] public recommendations;
    mapping(uint256 => uint256) public recommendationToRequest;

    // --- Events ---
    event LabTestRecommended(
        address indexed doctor,
        address indexed patient,
        string details
    );
    event LabTestRequested(
        uint256 indexed requestId,
        address indexed patient,
        address indexed lab,
        string details
    );
    event LabTestFeeSet(uint256 indexed requestId, uint256 fee);
    event LabResultUploaded(uint256 indexed requestId, string storjPath);
    event TestFeePaid(
        uint256 indexed requestId,
        address indexed patient,
        uint256 amount
    );
    event LabTestStarted(uint256 indexed requestId, address indexed lab);
    event LabTestRejected(uint256 indexed requestId, address indexed lab);
    event LabTestDelivered(uint256 indexed requestId, string storjPath);

    // --- Modifiers ---
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner");
        _;
    }

    modifier onlyPatient(uint256 requestId) {
        require(msg.sender == requests[requestId].patient, "Not patient");
        _;
    }

    modifier onlyLab(uint256 requestId) {
        require(msg.sender == requests[requestId].lab, "Not lab");
        _;
    }

    // --- Doctor functions ---
    function recommendLabTest(
        address patient,
        string calldata details
    ) external {
        recommendations.push(
            Recommendation({
                doctor: msg.sender,
                patient: patient,
                details: details,
                timestamp: block.timestamp,
                fulfilled: false,
                status: "pending"
            })
        );
        emit LabTestRecommended(msg.sender, patient, details);
    }

    function getRecommendationCount() external view returns (uint256) {
        return recommendations.length;
    }

    function getUnfulfilledRecommendations(
        address patient
    )
        external
        view
        returns (
            address[] memory doctors,
            string[] memory details,
            uint256[] memory timestamps,
            string[] memory statuses
        )
    {
        uint256 count = 0;
        for (uint256 i = 0; i < recommendations.length; i++) {
            if (
                recommendations[i].patient == patient &&
                !recommendations[i].fulfilled &&
                keccak256(bytes(recommendations[i].status)) ==
                keccak256(bytes("pending"))
            ) {
                count++;
            }
        }

        doctors = new address[](count);
        details = new string[](count);
        timestamps = new uint256[](count);
        statuses = new string[](count);

        uint256 index = 0;
        for (uint256 i = 0; i < recommendations.length; i++) {
            if (
                recommendations[i].patient == patient &&
                !recommendations[i].fulfilled &&
                keccak256(bytes(recommendations[i].status)) ==
                keccak256(bytes("pending"))
            ) {
                doctors[index] = recommendations[i].doctor;
                details[index] = recommendations[i].details;
                timestamps[index] = recommendations[i].timestamp;
                statuses[index] = recommendations[i].status;
                index++;
            }
        }
    }

    function getUnfulfilledRecommendationsWithIds(
        address patient
    )
        external
        view
        returns (
            uint256[] memory ids,
            address[] memory doctors,
            string[] memory details,
            uint256[] memory timestamps,
            string[] memory statuses
        )
    {
        uint256 count = 0;
        for (uint256 i = 0; i < recommendations.length; i++) {
            if (
                recommendations[i].patient == patient &&
                !recommendations[i].fulfilled &&
                keccak256(bytes(recommendations[i].status)) ==
                keccak256(bytes("pending"))
            ) {
                count++;
            }
        }

        ids = new uint256[](count);
        doctors = new address[](count);
        details = new string[](count);
        timestamps = new uint256[](count);
        statuses = new string[](count);

        uint256 index = 0;
        for (uint256 i = 0; i < recommendations.length; i++) {
            if (
                recommendations[i].patient == patient &&
                !recommendations[i].fulfilled &&
                keccak256(bytes(recommendations[i].status)) ==
                keccak256(bytes("pending"))
            ) {
                ids[index] = i;
                doctors[index] = recommendations[i].doctor;
                details[index] = recommendations[i].details;
                timestamps[index] = recommendations[i].timestamp;
                statuses[index] = recommendations[i].status;
                index++;
            }
        }
    }

    function isRecommendationRequested(
        uint256 recId
    ) external view returns (bool) {
        return recommendationToRequest[recId] != 0;
    }

    function fulfillRecommendation(uint256 recId) external {
        Recommendation storage rec = recommendations[recId];
        require(rec.patient == msg.sender, "Not your recommendation");
        require(!rec.fulfilled, "Already fulfilled");
        rec.fulfilled = true;
    }

    // --- Patient functions ---
    function requestLabTest(
        address lab,
        string calldata details,
        address doctor,
        bool isRecommended,
        uint256 recId
    ) external {
        require(lab != address(0), "Invalid lab");
        require(bytes(details).length > 0, "Details required");

        if (isRecommended) {
            require(recId < recommendations.length, "Invalid recommendation");
            Recommendation storage rec = recommendations[recId];
            require(rec.patient == msg.sender, "Not your recommendation");
            require(!rec.fulfilled, "Already requested");
            require(
                keccak256(bytes(rec.details)) == keccak256(bytes(details)),
                "Details mismatch"
            );
            require(rec.doctor == doctor, "Doctor mismatch");
            require(recommendationToRequest[recId] == 0, "Already requested");

            rec.fulfilled = true;
            rec.status = "requested";
        }

        requestCounter++;
        requests[requestCounter] = LabTestRequest({
            id: requestCounter,
            patient: msg.sender,
            doctor: doctor,
            lab: lab,
            details: details,
            fee: 0,
            isFeeSet: false,
            isPaid: false,
            storjPath: "",
            resultUploaded: false,
            isRecommendedByDoctor: isRecommended,
            started: false,
            rejected: false
        });

        patientToRequests[msg.sender].push(requestCounter);
        labToRequests[lab].push(requestCounter);

        if (isRecommended) {
            recommendationToRequest[recId] = requestCounter;
        }

        emit LabTestRequested(requestCounter, msg.sender, lab, details);
    }

    // --- Lab functions ---
    function setLabTestFee(
        uint256 requestId,
        uint256 fee
    ) external onlyLab(requestId) {
        LabTestRequest storage req = requests[requestId];
        require(!req.isFeeSet, "Fee already set");
        require(!req.isPaid, "Already paid");
        req.fee = fee;
        req.isFeeSet = true;
        emit LabTestFeeSet(requestId, fee);
    }

    function uploadLabResult(
        uint256 requestId,
        string calldata storjPath
    ) external onlyLab(requestId) {
        LabTestRequest storage req = requests[requestId];
        require(req.isFeeSet, "Fee not set");
        require(!req.resultUploaded, "Already uploaded");
        req.storjPath = storjPath;
        req.resultUploaded = true;
        emit LabResultUploaded(requestId, storjPath);
    }

    function payForLabTest(
        uint256 requestId
    ) external payable onlyPatient(requestId) {
        LabTestRequest storage req = requests[requestId];
        require(req.isFeeSet, "Fee not set");
        require(req.resultUploaded, "Result not uploaded");
        require(!req.isPaid, "Already paid");
        require(msg.value >= req.fee, "Insufficient");

        req.isPaid = true;
        payable(req.lab).transfer(req.fee);

        emit TestFeePaid(requestId, msg.sender, req.fee);
    }

    function startTest(uint256 requestId) external onlyLab(requestId) {
        LabTestRequest storage req = requests[requestId];
        require(!req.started && !req.rejected, "Already started/rejected");
        req.started = true;
        emit LabTestStarted(requestId, msg.sender);
    }

    function rejectTest(uint256 requestId) external onlyLab(requestId) {
        LabTestRequest storage req = requests[requestId];
        require(!req.started && !req.rejected, "Already started/rejected");
        req.rejected = true;
        emit LabTestRejected(requestId, msg.sender);
    }

    function deliverResult(
        uint256 requestId,
        string calldata storjPath
    ) external onlyLab(requestId) {
        LabTestRequest storage req = requests[requestId];
        require(req.resultUploaded, "Result not uploaded");
        req.storjPath = storjPath;
        emit LabTestDelivered(requestId, storjPath);
    }

    // --- Utility functions ---
    function getPatientRequestIds(
        address patient
    ) external view returns (uint256[] memory) {
        return patientToRequests[patient];
    }

    function getRequestDetails(
        uint256 requestId
    ) external view returns (LabTestRequest memory) {
        return requests[requestId];
    }

    function getPendingTests(
        address lab
    ) external view returns (LabTestRequest[] memory) {
        uint256[] memory allRequests = labToRequests[lab];
        uint256 count = 0;
        for (uint256 i = 0; i < allRequests.length; i++) {
            LabTestRequest memory r = requests[allRequests[i]];
            if (!r.isPaid && !r.rejected) count++;
        }

        LabTestRequest[] memory pending = new LabTestRequest[](count);
        uint256 index = 0;
        for (uint256 i = 0; i < allRequests.length; i++) {
            LabTestRequest memory r = requests[allRequests[i]];
            if (!r.isPaid && !r.rejected) {
                pending[index++] = r;
            }
        }
        return pending;
    }

    function getReadyResults(
        address lab
    ) external view returns (LabTestRequest[] memory) {
        uint256[] memory allRequests = labToRequests[lab];
        uint256 count = 0;
        for (uint256 i = 0; i < allRequests.length; i++) {
            LabTestRequest memory r = requests[allRequests[i]];
            if (r.resultUploaded && !r.isPaid && !r.rejected) count++;
        }

        LabTestRequest[] memory ready = new LabTestRequest[](count);
        uint256 index = 0;
        for (uint256 i = 0; i < allRequests.length; i++) {
            LabTestRequest memory r = requests[allRequests[i]];
            if (r.resultUploaded && !r.isPaid && !r.rejected) {
                ready[index++] = r;
            }
        }
        return ready;
    }

    function getPatientsByLab(
        address lab
    ) public view returns (address[] memory) {
        uint256[] memory requestIds = labToRequests[lab];
        address[] memory temp = new address[](requestIds.length);
        uint256 count = 0;

        for (uint256 i = 0; i < requestIds.length; i++) {
            address patientAddr = requests[requestIds[i]].patient;
            bool exists = false;

            // check if already added
            for (uint256 j = 0; j < count; j++) {
                if (temp[j] == patientAddr) {
                    exists = true;
                    break;
                }
            }

            if (!exists) {
                temp[count] = patientAddr;
                count++;
            }
        }

        // shrink array to actual size
        address[] memory uniquePatients = new address[](count);
        for (uint256 i = 0; i < count; i++) {
            uniquePatients[i] = temp[i];
        }

        return uniquePatients;
    }

    function getAllReports(
        address patient
    ) external view returns (LabTestRequest[] memory) {
        uint256[] memory ids = patientToRequests[patient];
        LabTestRequest[] memory reports = new LabTestRequest[](ids.length);

        for (uint256 i = 0; i < ids.length; i++) {
            reports[i] = requests[ids[i]];
        }

        return reports;
    }

    function getPendingByLab(
        address lab
    ) external view returns (LabTestRequest[] memory) {
        uint256[] memory ids = labToRequests[lab];
        uint256 count = 0;

        for (uint256 i = 0; i < ids.length; i++) {
            LabTestRequest memory r = requests[ids[i]];
            if (!r.started && !r.rejected) {
                count++;
            }
        }

        LabTestRequest[] memory results = new LabTestRequest[](count);
        uint256 index = 0;
        for (uint256 i = 0; i < ids.length; i++) {
            LabTestRequest memory r = requests[ids[i]];
            if (!r.started && !r.rejected) {
                results[index++] = r;
            }
        }
        return results;
    }

    function getPendingPayment(
        address patient
    ) external view returns (LabTestRequest[] memory) {
        uint256[] memory ids = patientToRequests[patient];
        uint256 count = 0;

        for (uint256 i = 0; i < ids.length; i++) {
            LabTestRequest memory r = requests[ids[i]];
            if (r.resultUploaded && !r.isPaid) {
                count++;
            }
        }

        LabTestRequest[] memory results = new LabTestRequest[](count);
        uint256 index = 0;
        for (uint256 i = 0; i < ids.length; i++) {
            LabTestRequest memory r = requests[ids[i]];
            if (r.resultUploaded && !r.isPaid) {
                results[index++] = r;
            }
        }
        return results;
    }

    function getCompletedReports(
        address patient
    ) external view returns (LabTestRequest[] memory) {
        uint256[] memory ids = patientToRequests[patient];
        uint256 count = 0;

        for (uint256 i = 0; i < ids.length; i++) {
            LabTestRequest memory r = requests[ids[i]];
            if (r.resultUploaded && r.isPaid) {
                count++;
            }
        }

        LabTestRequest[] memory results = new LabTestRequest[](count);
        uint256 index = 0;
        for (uint256 i = 0; i < ids.length; i++) {
            LabTestRequest memory r = requests[ids[i]];
            if (r.resultUploaded && r.isPaid) {
                results[index++] = r;
            }
        }
        return results;
    }

    function markAsPaid(uint256 requestId) external {
        LabTestRequest storage req = requests[requestId];

        // Just mark as paid
        req.isPaid = true;

        emit TestFeePaid(requestId, req.patient, req.fee);
    }

    function getAllRequestsByLab(
        address lab
    ) external view returns (LabTestRequest[] memory) {
        uint256[] memory ids = labToRequests[lab];
        LabTestRequest[] memory results = new LabTestRequest[](ids.length);

        for (uint256 i = 0; i < ids.length; i++) {
            results[i] = requests[ids[i]];
        }
        return results;
    }
}
