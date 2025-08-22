// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;
interface ILabTest {
    struct LabTestRequest {
        address patient;
        bool resultUploaded;
        bool isPaid;
        // Add other fields if needed
    }

    function markAsPaid(uint256 requestId) external payable;
    function getRequestDetails(
        uint256 requestId
    ) external view returns (LabTestRequest memory);
}

contract PatientInsurance {
    enum ClaimStatus {
        Pending,
        Approved,
        Rejected
    }
    enum RegistrationStatus {
        None,
        Pending,
        Approved,
        Rejected
    }

    struct RegistrationRequest {
        address patient;
        address insuranceCompany;
        string planName;
        RegistrationStatus status;
        uint256 requestDate;
        uint256 approvedDate;
    }

    struct Insurance {
        address patient;
        string planName;
        uint256 startDate;
        bool active;
    }

    struct Claim {
        uint256 claimId;
        uint256 date;
        ClaimStatus status;
        string details;
        uint256 amount;
        uint256 labRequestId;
        uint256 approvedDate;
        uint256 rejectedDate;
        string planName;
    }

    // New struct for richer response
    struct ApprovedPatient {
        address patient;
        string planName;
        uint256 requestDate;
        uint256 approvedDate;
    }

    mapping(address => Insurance) public insurances;
    mapping(address => Claim[]) public patientClaims;
    mapping(address => RegistrationRequest) public registrationRequests;
    address[] public insuredPatients;
    address[] public pendingRegistrations;

    // Add after: address[] public pendingRegistrations; (or after events)
    mapping(address => uint256) public insuranceFunds;

    event FundDeposited(address indexed company, uint256 amount);
    event FundWithdrawn(address indexed company, uint256 amount);

    event RegistrationRequested(address indexed patient, string planName);
    event RegistrationApproved(address indexed patient, string planName);
    event RegistrationRejected(address indexed patient, string planName);

    // Declare an event at the top of your contract
    event DebugInsuranceFunds(
        address insurer,
        uint256 fundBalance,
        uint256 claimAmount
    );

    event PatientRegistered(
        address indexed patient,
        string planName,
        uint256 startDate
    );
    event ClaimRequested(
        address indexed patient,
        uint256 claimId,
        string details,
        uint256 amount
    );
    event ClaimApproved(address indexed patient, uint256 claimId);
    event ClaimRejected(address indexed patient, uint256 claimId);

    address public labTestContract;

    function setLabTestContract(address _labTest) external {
        require(msg.sender == insuranceCompany, "Not authorized");
        labTestContract = _labTest;
    }

    modifier onlyValidInsurance(address _patient) {
        require(insurances[_patient].patient != address(0), "Not insured");
        require(
            block.timestamp <= insurances[_patient].startDate + 365 days,
            "Insurance expired"
        );
        _;
    }

    // Step 1: Patient requests to join insurance
    function requestInsuranceRegistration(
        address _insuranceCompany,
        string memory _planName
    ) external {
        require(
            insurances[msg.sender].patient == address(0),
            "Already insured"
        );

        registrationRequests[msg.sender] = RegistrationRequest({
            patient: msg.sender,
            insuranceCompany: _insuranceCompany,
            planName: _planName,
            status: RegistrationStatus.Pending,
            requestDate: block.timestamp,
            approvedDate: 0
        });

        pendingRegistrations.push(msg.sender);

        emit RegistrationRequested(msg.sender, _planName);
    }

    // Step 2a: Insurance company approves request
    function approveRegistration(
        address _patient
    ) external onlyPatientInsurance(_patient) {
        require(
            registrationRequests[_patient].status == RegistrationStatus.Pending,
            "No pending request"
        );

        registrationRequests[_patient].status = RegistrationStatus.Approved;
        registrationRequests[_patient].approvedDate = block.timestamp; // 🔹 set approved date

        insurances[_patient] = Insurance({
            patient: _patient,
            planName: registrationRequests[_patient].planName,
            startDate: block.timestamp,
            active: true
        });

        insuredPatients.push(_patient);

        emit RegistrationApproved(
            _patient,
            registrationRequests[_patient].planName
        );
    }

    // Step 2b: Insurance company rejects request
    function rejectRegistration(
        address _patient
    ) external onlyPatientInsurance(_patient) {
        require(
            registrationRequests[_patient].status == RegistrationStatus.Pending,
            "No pending request"
        );

        registrationRequests[_patient].status = RegistrationStatus.Rejected;

        emit RegistrationRejected(
            _patient,
            registrationRequests[_patient].planName
        );
    }

    function getPendingRegistrationsByCompany(
        address _company
    )
        external
        view
        returns (
            address[] memory patients,
            string[] memory planNames,
            uint256[] memory requestDates
        )
    {
        uint256 pendingCount = 0;
        for (uint256 i = 0; i < pendingRegistrations.length; i++) {
            RegistrationRequest memory req = registrationRequests[
                pendingRegistrations[i]
            ];
            if (
                req.insuranceCompany == _company &&
                req.status == RegistrationStatus.Pending
            ) {
                pendingCount++;
            }
        }

        patients = new address[](pendingCount);
        planNames = new string[](pendingCount);
        requestDates = new uint256[](pendingCount);

        uint256 index = 0;
        for (uint256 i = 0; i < pendingRegistrations.length; i++) {
            RegistrationRequest memory req = registrationRequests[
                pendingRegistrations[i]
            ];
            if (
                req.insuranceCompany == _company &&
                req.status == RegistrationStatus.Pending
            ) {
                patients[index] = req.patient;
                planNames[index] = req.planName;
                requestDates[index] = req.requestDate;
                index++;
            }
        }
    }

    // View all pending registration requests
    function getPendingRegistrations()
        external
        view
        returns (RegistrationRequest[] memory)
    {
        uint256 count = pendingRegistrations.length;
        RegistrationRequest[] memory requests = new RegistrationRequest[](
            count
        );

        for (uint256 i = 0; i < count; i++) {
            requests[i] = registrationRequests[pendingRegistrations[i]];
        }

        return requests;
    }

    address public insuranceCompany;

    modifier onlyPatientInsurance(address _patient) {
        require(
            registrationRequests[_patient].insuranceCompany == msg.sender,
            "Not authorized"
        );
        _;
    }

    constructor() {
        insuranceCompany = msg.sender; // deployer is the insurance company
    }

    function getTotalPatients() external view returns (uint256) {
        uint256 total = 0;

        for (uint256 i = 0; i < insuredPatients.length; i++) {
            address patientAddr = insuredPatients[i];

            // Only count if registration is approved
            if (
                registrationRequests[patientAddr].status ==
                RegistrationStatus.Approved
            ) {
                total++;
            }
        }

        return total;
    }

    function getTotalPatientsByCompany(
        address _company
    ) external view returns (uint256) {
        uint256 total = 0;

        for (uint256 i = 0; i < insuredPatients.length; i++) {
            address patientAddr = insuredPatients[i];

            // Check if approved AND linked to the given insurance company
            if (
                registrationRequests[patientAddr].status ==
                RegistrationStatus.Approved &&
                registrationRequests[patientAddr].insuranceCompany == _company
            ) {
                total++;
            }
        }

        return total;
    }

    function getPatientsByCompany(
        address _company
    ) external view returns (address[] memory patients) {
        uint256 total = 0;

        // First count how many patients match
        for (uint256 i = 0; i < insuredPatients.length; i++) {
            address patientAddr = insuredPatients[i];

            if (
                registrationRequests[patientAddr].status ==
                RegistrationStatus.Approved &&
                registrationRequests[patientAddr].insuranceCompany == _company
            ) {
                total++;
            }
        }

        // Allocate array
        patients = new address[](total);

        // Fill array
        uint256 index = 0;
        for (uint256 i = 0; i < insuredPatients.length; i++) {
            address patientAddr = insuredPatients[i];

            if (
                registrationRequests[patientAddr].status ==
                RegistrationStatus.Approved &&
                registrationRequests[patientAddr].insuranceCompany == _company
            ) {
                patients[index] = patientAddr;
                index++;
            }
        }
    }

    function getApprovedPatientsByCompany(
        address _company
    ) external view returns (address[] memory) {
        uint256 count = 0;
        for (uint256 i = 0; i < insuredPatients.length; i++) {
            if (
                registrationRequests[insuredPatients[i]].status ==
                RegistrationStatus.Approved &&
                registrationRequests[insuredPatients[i]].insuranceCompany ==
                _company
            ) {
                count++;
            }
        }

        address[] memory approved = new address[](count);
        uint256 index = 0;
        for (uint256 i = 0; i < insuredPatients.length; i++) {
            if (
                registrationRequests[insuredPatients[i]].status ==
                RegistrationStatus.Approved &&
                registrationRequests[insuredPatients[i]].insuranceCompany ==
                _company
            ) {
                approved[index] = insuredPatients[i];
                index++;
            }
        }

        return approved;
    }

    function getApprovedPatientsDetailedByCompany(
        address _company
    ) external view returns (ApprovedPatient[] memory) {
        uint256 count = 0;
        for (uint256 i = 0; i < insuredPatients.length; i++) {
            if (
                registrationRequests[insuredPatients[i]].status ==
                RegistrationStatus.Approved &&
                registrationRequests[insuredPatients[i]].insuranceCompany ==
                _company
            ) {
                count++;
            }
        }

        ApprovedPatient[] memory approved = new ApprovedPatient[](count);
        uint256 index = 0;
        for (uint256 i = 0; i < insuredPatients.length; i++) {
            RegistrationRequest memory req = registrationRequests[
                insuredPatients[i]
            ];
            if (
                req.status == RegistrationStatus.Approved &&
                req.insuranceCompany == _company
            ) {
                approved[index] = ApprovedPatient({
                    patient: req.patient,
                    planName: req.planName,
                    requestDate: req.requestDate,
                    approvedDate: req.approvedDate
                });
                index++;
            }
        }
        return approved;
    }

    // Get insurance details for a specific patient
    function getPatientInsurance(
        address _patient
    )
        external
        view
        returns (
            address insuranceCompanyAddr,
            string memory planName,
            uint256 startDate,
            bool active,
            bool valid
        )
    {
        Insurance memory ins = insurances[_patient];
        address company = registrationRequests[_patient].insuranceCompany;
        return (
            company, // insurance company address
            ins.planName,
            ins.startDate,
            ins.active,
            isInsuranceValid(_patient)
        );
    }

    // Insurance company deposits ETH to pay future claims
    function depositFunds() external payable {
        require(msg.value > 0, "Must deposit > 0");
        insuranceFunds[msg.sender] += msg.value;
        emit FundDeposited(msg.sender, msg.value);
    }

    // Withdraw unused funds
    function withdrawFunds(uint256 amount) external {
        require(insuranceFunds[msg.sender] >= amount, "Insufficient funds");
        insuranceFunds[msg.sender] -= amount;
        payable(msg.sender).transfer(amount);
        emit FundWithdrawn(msg.sender, amount);
    }

    // ================= Claims Logic =================
    function requestClaim(
        string memory _details,
        uint256 _amount,
        uint256 _labRequestId
    ) external onlyValidInsurance(msg.sender) {
        uint256 claimId = patientClaims[msg.sender].length;

        // Fetch the patient’s insurance plan
        Insurance memory ins = insurances[msg.sender];

        patientClaims[msg.sender].push(
            Claim({
                claimId: claimId,
                labRequestId: _labRequestId,
                details: _details,
                amount: _amount,
                date: block.timestamp,
                status: ClaimStatus.Pending,
                approvedDate: 0,
                rejectedDate: 0,
                planName: ins.planName
            })
        );

        emit ClaimRequested(msg.sender, claimId, _details, _amount);
    }

    function approveClaim(
        address _patient,
        uint256 _claimId,
        uint256 _labRequestId
    ) external {
        require(
            registrationRequests[_patient].insuranceCompany == msg.sender,
            "Not authorized"
        );

        ILabTest(labTestContract).markAsPaid(_labRequestId);

        Claim storage claim = patientClaims[_patient][_claimId];
        claim.status = ClaimStatus.Approved;
        claim.approvedDate = block.timestamp;

        Insurance memory ins = insurances[_patient];
        claim.planName = ins.planName;

        emit ClaimApproved(_patient, _claimId);
    }

    function rejectClaim(address _patient, uint256 _claimId) external {
        Claim storage claim = patientClaims[_patient][_claimId];
        require(claim.status == ClaimStatus.Pending, "Already processed");

        claim.status = ClaimStatus.Rejected;
        claim.rejectedDate = block.timestamp;

        emit ClaimRejected(_patient, _claimId);
    }

    function isInsuranceValid(address _patient) public view returns (bool) {
        Insurance memory ins = insurances[_patient];
        if (ins.patient == address(0)) return false;
        return block.timestamp <= ins.startDate + 365 days && ins.active;
    }

    function getAllInsuredPatients() external view returns (address[] memory) {
        return insuredPatients;
    }

    function getPatientClaims(
        address _patient
    ) external view returns (Claim[] memory) {
        return patientClaims[_patient];
    }

    function getInsurance(
        address _patient
    )
        external
        view
        returns (
            string memory planName,
            uint256 startDate,
            bool active,
            bool valid
        )
    {
        Insurance memory ins = insurances[_patient];
        return (
            ins.planName,
            ins.startDate,
            ins.active,
            isInsuranceValid(_patient)
        );
    }
    // Return all pending claims for patients insured by a specific company
    function getPendingClaimsByCompany(
        address _company
    )
        external
        view
        returns (
            address[] memory patients,
            uint256[] memory claimIds,
            uint256[] memory labRequestIds,
            string[] memory details,
            uint256[] memory amounts,
            uint256[] memory dates
        )
    {
        // Count
        uint256 totalPending = 0;
        for (uint256 i = 0; i < insuredPatients.length; i++) {
            address patientAddr = insuredPatients[i];
            Insurance memory ins = insurances[patientAddr];
            if (
                ins.patient != address(0) &&
                ins.active &&
                registrationRequests[patientAddr].insuranceCompany == _company
            ) {
                Claim[] memory claims = patientClaims[patientAddr];
                for (uint256 j = 0; j < claims.length; j++) {
                    if (claims[j].status == ClaimStatus.Pending) {
                        totalPending++;
                    }
                }
            }
        }

        // Allocate
        patients = new address[](totalPending);
        claimIds = new uint256[](totalPending);
        labRequestIds = new uint256[](totalPending);
        details = new string[](totalPending);
        amounts = new uint256[](totalPending);
        dates = new uint256[](totalPending);

        // Fill
        uint256 index = 0;
        for (uint256 i = 0; i < insuredPatients.length; i++) {
            address patientAddr = insuredPatients[i];
            Insurance memory ins = insurances[patientAddr];
            if (
                ins.patient != address(0) &&
                ins.active &&
                registrationRequests[patientAddr].insuranceCompany == _company
            ) {
                Claim[] memory claims = patientClaims[patientAddr];
                for (uint256 j = 0; j < claims.length; j++) {
                    if (claims[j].status == ClaimStatus.Pending) {
                        patients[index] = patientAddr;
                        claimIds[index] = claims[j].claimId;
                        labRequestIds[index] = claims[j].labRequestId;
                        details[index] = claims[j].details;
                        amounts[index] = claims[j].amount;
                        dates[index] = claims[j].date;
                        index++;
                    }
                }
            }
        }
    }

    // Return all approved claims for patients insured by a specific company
    function getApprovedClaimsByCompany(
        address _company
    )
        external
        view
        returns (
            address[] memory patients,
            uint256[] memory claimIds,
            uint256[] memory labRequestIds,
            string[] memory details,
            uint256[] memory amounts,
            uint256[] memory dates,
            uint256[] memory approvedDates, // NEW
            string[] memory planNames // NEW
        )
    {
        uint256 totalApproved = 0;

        // Count approved claims
        for (uint256 i = 0; i < insuredPatients.length; i++) {
            address patientAddr = insuredPatients[i];
            Insurance memory ins = insurances[patientAddr];
            if (
                ins.patient != address(0) &&
                ins.active &&
                registrationRequests[patientAddr].insuranceCompany == _company
            ) {
                Claim[] memory claims = patientClaims[patientAddr];
                for (uint256 j = 0; j < claims.length; j++) {
                    if (claims[j].status == ClaimStatus.Approved) {
                        totalApproved++;
                    }
                }
            }
        }

        // Allocate
        patients = new address[](totalApproved);
        claimIds = new uint256[](totalApproved);
        labRequestIds = new uint256[](totalApproved);
        details = new string[](totalApproved);
        amounts = new uint256[](totalApproved);
        dates = new uint256[](totalApproved);
        approvedDates = new uint256[](totalApproved); // NEW
        planNames = new string[](totalApproved); // NEW

        // Fill
        uint256 index = 0;
        for (uint256 i = 0; i < insuredPatients.length; i++) {
            address patientAddr = insuredPatients[i];
            Insurance memory ins = insurances[patientAddr];
            if (
                ins.patient != address(0) &&
                ins.active &&
                registrationRequests[patientAddr].insuranceCompany == _company
            ) {
                Claim[] memory claims = patientClaims[patientAddr];
                for (uint256 j = 0; j < claims.length; j++) {
                    if (claims[j].status == ClaimStatus.Approved) {
                        patients[index] = patientAddr;
                        claimIds[index] = claims[j].claimId;
                        labRequestIds[index] = claims[j].labRequestId;
                        details[index] = claims[j].details;
                        amounts[index] = claims[j].amount;
                        dates[index] = claims[j].date;
                        approvedDates[index] = claims[j].approvedDate; // NEW
                        planNames[index] = claims[j].planName; // NEW
                        index++;
                    }
                }
            }
        }
    }

    // Return all rejected claims for patients insured by a specific company
    function getRejectedClaimsByCompany(
        address _company
    )
        external
        view
        returns (
            address[] memory patients,
            uint256[] memory claimIds,
            uint256[] memory labRequestIds,
            string[] memory details,
            uint256[] memory amounts,
            uint256[] memory dates,
            uint256[] memory rejectedDates
        )
    {
        uint256 totalRejected = 0;

        // Count rejected claims
        for (uint256 i = 0; i < insuredPatients.length; i++) {
            address patientAddr = insuredPatients[i];
            Insurance memory ins = insurances[patientAddr];
            if (
                ins.patient != address(0) &&
                ins.active &&
                registrationRequests[patientAddr].insuranceCompany == _company
            ) {
                Claim[] memory claims = patientClaims[patientAddr];
                for (uint256 j = 0; j < claims.length; j++) {
                    if (claims[j].status == ClaimStatus.Rejected) {
                        totalRejected++;
                    }
                }
            }
        }

        // Allocate arrays
        patients = new address[](totalRejected);
        claimIds = new uint256[](totalRejected);
        labRequestIds = new uint256[](totalRejected);
        details = new string[](totalRejected);
        amounts = new uint256[](totalRejected);
        dates = new uint256[](totalRejected);
        rejectedDates = new uint256[](totalRejected);

        // Fill arrays
        uint256 index = 0;
        for (uint256 i = 0; i < insuredPatients.length; i++) {
            address patientAddr = insuredPatients[i];
            Insurance memory ins = insurances[patientAddr];
            if (
                ins.patient != address(0) &&
                ins.active &&
                registrationRequests[patientAddr].insuranceCompany == _company
            ) {
                Claim[] memory claims = patientClaims[patientAddr];
                for (uint256 j = 0; j < claims.length; j++) {
                    if (claims[j].status == ClaimStatus.Rejected) {
                        patients[index] = patientAddr;
                        claimIds[index] = claims[j].claimId;
                        labRequestIds[index] = claims[j].labRequestId;
                        details[index] = claims[j].details;
                        amounts[index] = claims[j].amount;
                        dates[index] = claims[j].date;
                        rejectedDates[index] = claims[j].rejectedDate;
                        index++;
                    }
                }
            }
        }
    }
}
