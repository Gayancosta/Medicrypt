// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract MedicalAccessManager {
    struct Document {
        address owner;
        string storjPath;
        mapping(address => string) sharedKeys; // doctor => encrypted AES key
        address[] grantedDoctors;
    }

    struct AccessRequest {
        uint256 id;
        address requester;
        address patient;
        string objectKey;
        string permissions;
        string accessType; // e.g. "full" or "limited"
        uint256 timestamp;
        string status; // "pending", "approved", "revoked"
    }

    mapping(string => Document) private documents; // storjPath => Document
    mapping(uint256 => AccessRequest) public requests;
    uint256 public requestCount;

    event DocumentKeyStored(address indexed owner, string storjPath);
    event AccessGranted(
        address indexed patient,
        address indexed doctor,
        string storjPath
    );
    event AccessRevoked(
        address indexed patient,
        address indexed doctor,
        string storjPath
    );
    event AccessRequested(
        uint256 indexed id,
        address requester,
        address patient,
        string storjPath
    );

    modifier onlyOwner(string memory storjPath) {
        require(documents[storjPath].owner == msg.sender, "Not owner");
        _;
    }

    // Store AES key on upload (called by patient)
    mapping(address => string[]) public ownerDocuments;

    function storeDocumentKey(string memory storjPath) external {
        documents[storjPath].owner = msg.sender;
        documents[storjPath].storjPath = storjPath;
        ownerDocuments[msg.sender].push(storjPath);
        emit DocumentKeyStored(msg.sender, storjPath);
    }

    // Request access (called by doctor)
    function requestAccess(
        address patient,
        string memory storjPath,
        string memory permissions,
        string memory accessType
    ) external {
        requests[requestCount] = AccessRequest({
            id: requestCount,
            requester: msg.sender,
            patient: patient,
            objectKey: storjPath,
            permissions: permissions,
            accessType: accessType,
            timestamp: block.timestamp,
            status: "pending"
        });

        emit AccessRequested(requestCount, msg.sender, patient, storjPath);
        requestCount++;
    }

    // Grant access by saving encrypted AES key
    function grantAccess(
        string memory storjPath,
        address doctor,
        string memory encryptedKey
    ) external onlyOwner(storjPath) {
        documents[storjPath].sharedKeys[doctor] = encryptedKey;
        documents[storjPath].grantedDoctors.push(doctor);

        emit AccessGranted(msg.sender, doctor, storjPath);
    }

    // Revoke access
    function revokeAccess(
        string memory storjPath,
        address doctor
    ) external onlyOwner(storjPath) {
        delete documents[storjPath].sharedKeys[doctor];

        // remove doctor from grantedDoctors
        address[] storage doctors = documents[storjPath].grantedDoctors;
        for (uint i = 0; i < doctors.length; i++) {
            if (doctors[i] == doctor) {
                doctors[i] = doctors[doctors.length - 1];
                doctors.pop();
                break;
            }
        }

        emit AccessRevoked(msg.sender, doctor, storjPath);
    }

    // Patient can read the encrypted AES key they stored
    function getOwnDocumentKey(
        string memory storjPath
    ) external view returns (string memory) {
        require(documents[storjPath].owner == msg.sender, "Not owner");
        return documents[storjPath].sharedKeys[msg.sender];
    }

    // Doctor can retrieve their encrypted AES key
    function getEncryptedKey(
        string memory storjPath
    ) external view returns (string memory) {
        return documents[storjPath].sharedKeys[msg.sender];
    }

    // List all access requests (frontend can filter)
    function getAllRequests() external view returns (AccessRequest[] memory) {
        AccessRequest[] memory result = new AccessRequest[](requestCount);
        for (uint i = 0; i < requestCount; i++) {
            result[i] = requests[i];
        }
        return result;
    }
}
