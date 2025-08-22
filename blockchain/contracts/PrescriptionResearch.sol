// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract PrescriptionResearch {
    struct Prescription {
        uint256 id;
        address patient;
        address doctor;
        string diagnosis;
        string medications;
        string notes;
        uint256 timestamp;
    }

    struct ResearchRecord {
        bytes32 anonId;
        string diagnosis;
        string medications;
        uint256 timestamp;
    }

    mapping(address => bool) public isDoctor;
    address public owner;

    uint256 private _nextId = 1;
    mapping(address => Prescription[]) private _prescriptionsByPatient;
    mapping(address => Prescription[]) private _prescriptionsByDoctor;
    ResearchRecord[] private _researchRecords;

    event DoctorAdded(address indexed doctor);
    event DoctorRemoved(address indexed doctor);
    event PrescriptionIssued(
        uint256 indexed id,
        address indexed patient,
        address indexed doctor
    );
    event ResearchRecordAdded(bytes32 indexed anonId, uint256 indexed atIndex);

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    constructor(address[] memory initialDoctors) {
        owner = msg.sender;
        isDoctor[msg.sender] = true;
        for (uint256 i = 0; i < initialDoctors.length; i++) {
            isDoctor[initialDoctors[i]] = true;
            emit DoctorAdded(initialDoctors[i]);
        }
    }

    function addDoctor(address doctor) external onlyOwner {
        isDoctor[doctor] = true;
        emit DoctorAdded(doctor);
    }

    function removeDoctor(address doctor) external onlyOwner {
        isDoctor[doctor] = false;
        emit DoctorRemoved(doctor);
    }

    // issue prescription
    function issuePrescription(
        address patient,
        string calldata diagnosis,
        string calldata medications,
        string calldata notes,
        bool shareAnonymously,
        uint256 salt
    ) external {
        uint256 id = _nextId++;

        Prescription memory newRx = Prescription({
            id: id,
            patient: patient,
            doctor: msg.sender,
            diagnosis: diagnosis,
            medications: medications,
            notes: notes,
            timestamp: block.timestamp
        });

        _prescriptionsByPatient[patient].push(newRx);
        _prescriptionsByDoctor[msg.sender].push(newRx);

        emit PrescriptionIssued(id, patient, msg.sender);

        if (shareAnonymously) {
            bytes32 anonId = keccak256(
                abi.encodePacked(patient, salt, block.chainid)
            );
            _researchRecords.push(
                ResearchRecord({
                    anonId: anonId,
                    diagnosis: diagnosis,
                    medications: medications,
                    timestamp: block.timestamp
                })
            );
            emit ResearchRecordAdded(anonId, _researchRecords.length - 1);
        }
    }

    function getPrescriptionCount(
        address patient
    ) external view returns (uint256) {
        return _prescriptionsByPatient[patient].length;
    }

    function getPrescriptionByIndex(
        address patient,
        uint256 index
    )
        external
        view
        returns (
            uint256 id,
            address patientAddr,
            address doctor,
            string memory diagnosis,
            string memory medications,
            string memory notes,
            uint256 timestamp
        )
    {
        Prescription memory p = _prescriptionsByPatient[patient][index];
        return (
            p.id,
            p.patient,
            p.doctor,
            p.diagnosis,
            p.medications,
            p.notes,
            p.timestamp
        );
    }

    // ✅ Fixed: Get all prescriptions for a patient
    function getPrescriptionsByPatient(
        address _patient
    ) external view returns (Prescription[] memory) {
        return _prescriptionsByPatient[_patient];
    }

    // ✅ Fixed: Get all prescriptions by a doctor
    function getPrescriptionsByDoctor(
        address _doctor
    ) external view returns (Prescription[] memory) {
        return _prescriptionsByDoctor[_doctor];
    }

    function getResearchCount() external view returns (uint256) {
        return _researchRecords.length;
    }

    function getResearchRecords(
        uint256 offset,
        uint256 limit
    )
        external
        view
        returns (
            bytes32[] memory anonIds,
            string[] memory diagnoses,
            string[] memory meds,
            uint256[] memory timestamps
        )
    {
        uint256 total = _researchRecords.length;
        if (offset >= total) {
            return (
                new bytes32[](0),
                new string[](0),
                new string[](0),
                new uint256[](0)
            );
        }
        uint256 end = offset + limit;
        if (end > total) end = total;

        uint256 size = end - offset;
        anonIds = new bytes32[](size);
        diagnoses = new string[](size);
        meds = new string[](size);
        timestamps = new uint256[](size);

        for (uint256 i = 0; i < size; i++) {
            ResearchRecord memory r = _researchRecords[offset + i];
            anonIds[i] = r.anonId;
            diagnoses[i] = r.diagnosis;
            meds[i] = r.medications;
            timestamps[i] = r.timestamp;
        }
    }
}
