// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract PatientRegistry {
    struct Patient {
        string title;
        string firstName;
        string lastName;
        string gender;
        string dob;
        string bloodGroup;
        uint256 weight;
        uint256 height;
        string nic;
        string patientAddress;
        string phone;
        string email;
        string emergencyContact;
        bytes32 passwordHash;
        bool isRegistered;
    }

    struct EmergencyContact {
        string name;
        string phone;
        string relationship;
    }

    mapping(address => Patient) private patients;
    mapping(address => EmergencyContact) private emergencyContacts;
    address[] private patientAddresses;

    // Events
    event PatientRegistered(
        address indexed patientAddress,
        string firstName,
        string lastName
    );
    event FileAdded(address indexed patient, string cid);
    event AccessGranted(string cid, address indexed grantee);

    // File Access Control
    mapping(address => string[]) private patientFiles;
    mapping(string => mapping(address => bool)) private fileAccess;

    function registerPatient(
        string memory _title,
        string memory _firstName,
        string memory _lastName,
        string memory _gender,
        string memory _dob,
        string memory _bloodGroup,
        uint256 _weight,
        uint256 _height,
        string memory _nic,
        string memory _patientAddress,
        string memory _phone,
        string memory _email,
        string memory _emergencyContact,
        string memory _password
    ) public {
        require(
            !patients[msg.sender].isRegistered,
            "Patient already registered"
        );

        patients[msg.sender] = Patient({
            title: _title,
            firstName: _firstName,
            lastName: _lastName,
            gender: _gender,
            dob: _dob,
            bloodGroup: _bloodGroup,
            weight: _weight,
            height: _height,
            nic: _nic,
            patientAddress: _patientAddress,
            phone: _phone,
            email: _email,
            emergencyContact: _emergencyContact,
            passwordHash: keccak256(abi.encodePacked(_password)),
            isRegistered: true
        });

        patientAddresses.push(msg.sender);
        emit PatientRegistered(msg.sender, _firstName, _lastName);
    }

    function updatePatientProfile(
        string memory _email,
        string memory _phone,
        string memory _patientAddress,
        uint256 _weight,
        uint256 _height
    ) public {
        require(patients[msg.sender].isRegistered, "Patient not registered");

        patients[msg.sender].email = _email;
        patients[msg.sender].phone = _phone;
        patients[msg.sender].patientAddress = _patientAddress;
        patients[msg.sender].weight = _weight;
        patients[msg.sender].height = _height;
    }

    function updatePatientProfile(
        string memory _firstName,
        string memory _lastName,
        string memory _gender,
        string memory _dob,
        string memory _bloodGroup,
        uint256 _weight,
        uint256 _height,
        string memory _patientAddress,
        string memory _phone,
        string memory _email
    ) public {
        require(patients[msg.sender].isRegistered, "Patient not registered");

        Patient storage p = patients[msg.sender];

        p.firstName = _firstName;
        p.lastName = _lastName;
        p.gender = _gender;
        p.dob = _dob;
        p.bloodGroup = _bloodGroup;
        p.weight = _weight;
        p.height = _height;
        p.patientAddress = _patientAddress;
        p.phone = _phone;
        p.email = _email;
    }

    function addEmergencyContact(
        string memory _name,
        string memory _phone,
        string memory _relationship
    ) public {
        emergencyContacts[msg.sender] = EmergencyContact(
            _name,
            _phone,
            _relationship
        );
    }

    function getPatientByAddress(
        address _addr
    )
        public
        view
        returns (
            string memory title,
            string memory firstName,
            string memory lastName,
            string memory gender,
            string memory dob,
            string memory bloodGroup,
            uint256 weight,
            uint256 height,
            string memory nic,
            string memory patientAddress,
            string memory phone,
            string memory email,
            string memory emergencyContact,
            bool isRegistered
        )
    {
        Patient memory p = patients[_addr];
        return (
            p.title,
            p.firstName,
            p.lastName,
            p.gender,
            p.dob,
            p.bloodGroup,
            p.weight,
            p.height,
            p.nic,
            p.patientAddress,
            p.phone,
            p.email,
            p.emergencyContact,
            p.isRegistered
        );
    }

    function getEmergencyContact(
        address _patient
    )
        public
        view
        returns (
            string memory name,
            string memory phone,
            string memory relationship
        )
    {
        EmergencyContact memory contact = emergencyContacts[_patient];
        return (contact.name, contact.phone, contact.relationship);
    }

    function loginPatient(
        string memory _email,
        string memory _password
    ) public view returns (bool) {
        require(patients[msg.sender].isRegistered, "Patient not registered");

        bool emailMatches = keccak256(
            abi.encodePacked(patients[msg.sender].email)
        ) == keccak256(abi.encodePacked(_email));
        bool passwordMatches = patients[msg.sender].passwordHash ==
            keccak256(abi.encodePacked(_password));

        return emailMatches && passwordMatches;
    }

    function isPatientRegistered(address _addr) public view returns (bool) {
        return patients[_addr].isRegistered;
    }

    function getAllPatients() public view returns (address[] memory) {
        return patientAddresses;
    }

    function addFile(string calldata cid) external {
        require(patients[msg.sender].isRegistered, "Patient not registered");
        require(bytes(cid).length > 0, "CID cannot be empty");

        patientFiles[msg.sender].push(cid);
        fileAccess[cid][msg.sender] = true;

        emit FileAdded(msg.sender, cid);
    }

    function getFilesByPatient(
        address patient
    ) external view returns (string[] memory) {
        return patientFiles[patient];
    }

    function grantAccess(string calldata cid, address grantee) external {
        require(patients[msg.sender].isRegistered, "Patient not registered");
        require(grantee != address(0), "Invalid grantee address");
        require(bytes(cid).length > 0, "CID cannot be empty");

        bool ownsFile = false;
        string[] memory files = patientFiles[msg.sender];
        for (uint i = 0; i < files.length; i++) {
            if (keccak256(bytes(files[i])) == keccak256(bytes(cid))) {
                ownsFile = true;
                break;
            }
        }

        require(ownsFile, "You do not own this file");

        fileAccess[cid][grantee] = true;
        emit AccessGranted(cid, grantee);
    }

    function hasAccess(
        string calldata cid,
        address user
    ) external view returns (bool) {
        return fileAccess[cid][user];
    }
}
