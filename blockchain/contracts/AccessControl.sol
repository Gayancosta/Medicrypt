// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract AccessControl {
    // ---------------- File Management ----------------

    // Mapping: patient => (objectKey => AES key)
    mapping(address => mapping(string => string)) private documentKeys;

    // Mapping: objectKey => category
    mapping(string => string) public documentCategories;

    // Mapping: objectKey => (grantee => encrypted AES key)
    mapping(string => mapping(address => string)) public sharedKeys;

    // Mapping: objectKey => (grantee => expiry timestamp)
    mapping(string => mapping(address => uint256)) public accessExpiry;

    // Track uploaded object keys per patient
    mapping(address => string[]) private userUploadedKeys;

    // ---------------- Access Requests ----------------

    struct AccessRequest {
        address patient;
        string objectKey;
        address requester;
    }

    AccessRequest[] public allRequests;
    mapping(address => mapping(string => address[])) public accessRequests;

    mapping(address => bytes) public publicKeys;

    // ---------------- Events ----------------
    event AccessRequested(address indexed requester, string objectKey);
    event AccessGranted(
        address indexed grantee,
        string objectKey,
        uint256 expiry
    );
    event AccessRevoked(address indexed grantee, string objectKey);
    event AccessRequestCleared(address indexed requester, string objectKey);

    // ---------------- File Functions ----------------

    /// Store AES key + category for a patient's document
    function storeDocumentKey(
        string memory objectKey,
        string memory aesKey,
        string memory category
    ) public {
        require(bytes(objectKey).length > 0, "Invalid objectKey");
        require(bytes(aesKey).length > 0, "Invalid aesKey");

        if (bytes(documentKeys[msg.sender][objectKey]).length == 0) {
            userUploadedKeys[msg.sender].push(objectKey);
        }

        documentKeys[msg.sender][objectKey] = aesKey;
        documentCategories[objectKey] = category;
    }

    /// Get category of a document
    function getDocumentCategory(
        string memory objectKey
    ) external view returns (string memory) {
        return documentCategories[objectKey];
    }

    /// Get your own AES key for a document
    function getOwnDocumentKey(
        string memory objectKey
    ) public view returns (string memory) {
        return documentKeys[msg.sender][objectKey];
    }

    /// Get granted AES key (encrypted for grantee) if not expired
    function getGrantedKey(
        string memory objectKey
    ) public view returns (string memory) {
        if (!hasAccess(objectKey, msg.sender)) {
            return "";
        }
        return sharedKeys[objectKey][msg.sender];
    }

    /// Check if access has been granted and still valid
    function hasAccess(
        string memory objectKey,
        address grantee
    ) public view returns (bool) {
        if (bytes(sharedKeys[objectKey][grantee]).length == 0) return false;
        uint256 expiry = accessExpiry[objectKey][grantee];
        if (expiry != 0 && block.timestamp > expiry) return false;
        return true;
    }

    function revokeIfExpired(string memory objectKey, address grantee) public {
        uint256 expiry = accessExpiry[objectKey][grantee];
        if (expiry != 0 && block.timestamp > expiry) {
            delete sharedKeys[objectKey][grantee];
            delete accessExpiry[objectKey][grantee];
            emit AccessRevoked(grantee, objectKey);
        }
    }

    /// Get your uploaded documents
    function getMyDocuments() public view returns (string[] memory) {
        return userUploadedKeys[msg.sender];
    }

    /// Get documents of another user
    function getUserUploadedKeys(
        address user
    ) external view returns (string[] memory) {
        return userUploadedKeys[user];
    }

    // ---------------- Access Management ----------------

    function grantAccess(
        string memory objectKey,
        address grantee,
        string memory encryptedAesKey,
        uint256 duration // in seconds, 0 = unlimited
    ) public {
        require(
            bytes(documentKeys[msg.sender][objectKey]).length != 0,
            "Document not owned"
        );

        sharedKeys[objectKey][grantee] = encryptedAesKey;
        if (duration > 0) {
            accessExpiry[objectKey][grantee] = block.timestamp + duration;
        } else {
            accessExpiry[objectKey][grantee] = 0; // unlimited
        }

        emit AccessGranted(
            grantee,
            objectKey,
            accessExpiry[objectKey][grantee]
        );
    }

    function revokeAccess(string memory objectKey, address grantee) public {
        require(
            bytes(documentKeys[msg.sender][objectKey]).length != 0,
            "Document not owned"
        );
        require(
            bytes(sharedKeys[objectKey][grantee]).length != 0,
            "Access not granted"
        );

        delete sharedKeys[objectKey][grantee];
        delete accessExpiry[objectKey][grantee];

        emit AccessRevoked(grantee, objectKey);
    }

    function requestAccess(address patient, string memory objectKey) external {
        require(patient != msg.sender, "Cannot request your own file");

        address[] storage requests = accessRequests[patient][objectKey];
        for (uint i = 0; i < requests.length; i++) {
            require(requests[i] != msg.sender, "Request already exists");
        }

        requests.push(msg.sender);

        allRequests.push(
            AccessRequest({
                patient: patient,
                objectKey: objectKey,
                requester: msg.sender
            })
        );

        emit AccessRequested(msg.sender, objectKey);
    }

    function getAllRequests() external view returns (AccessRequest[] memory) {
        return allRequests;
    }

    function clearAccessRequest(
        string memory objectKey,
        address requester
    ) external {
        address[] storage requests = accessRequests[msg.sender][objectKey];
        uint len = requests.length;

        for (uint i = 0; i < len; i++) {
            if (requests[i] == requester) {
                requests[i] = requests[len - 1];
                requests.pop();
                emit AccessRequestCleared(requester, objectKey);
                return;
            }
        }

        revert("Request not found");
    }

    function registerPublicKey(bytes memory publicKey) public {
        publicKeys[msg.sender] = publicKey;
    }

    function getAccessRequests(
        string memory objectKey
    ) external view returns (address[] memory) {
        return accessRequests[msg.sender][objectKey];
    }
}
