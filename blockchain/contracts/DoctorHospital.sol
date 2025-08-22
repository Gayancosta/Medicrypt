// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract DoctorHospital {
    enum RequestStatus {
        Pending,
        Approved,
        Rejected
    }

    struct Request {
        address doctor;
        RequestStatus status;
    }

    // Stores which hospitals a doctor is approved to work with
    mapping(address => address[]) public doctorToHospitals;

    // Each hospital receives an array of requests
    mapping(address => Request[]) public hospitalRequests;

    // Events
    event WorkRequestSent(address indexed doctor, address indexed hospital);
    event WorkRequestResponded(
        address indexed hospital,
        address indexed doctor,
        bool approved
    );
    event WorkLeft(address indexed doctor, address indexed hospital);
    event DoctorRemoved(address indexed hospital, address indexed doctor);

    // --- existing functions unchanged ---
    function requestToWork(address hospital) public {
        Request[] storage requests = hospitalRequests[hospital];

        for (uint i = 0; i < requests.length; i++) {
            if (requests[i].doctor == msg.sender) {
                require(
                    requests[i].status != RequestStatus.Pending,
                    "Already requested and pending"
                );

                requests[i].status = RequestStatus.Pending;
                emit WorkRequestSent(msg.sender, hospital);
                return;
            }
        }

        requests.push(Request(msg.sender, RequestStatus.Pending));
        emit WorkRequestSent(msg.sender, hospital);
    }

    function respondToRequest(address doctor, bool approve) public {
        Request[] storage requests = hospitalRequests[msg.sender];
        for (uint i = 0; i < requests.length; i++) {
            if (
                requests[i].doctor == doctor &&
                requests[i].status == RequestStatus.Pending
            ) {
                if (approve) {
                    doctorToHospitals[doctor].push(msg.sender);
                    requests[i].status = RequestStatus.Approved;
                } else {
                    requests[i].status = RequestStatus.Rejected;
                }
                emit WorkRequestResponded(msg.sender, doctor, approve);
                return;
            }
        }
        revert("Request not found or already processed");
    }

    function leaveWork(address hospital) public {
        address[] storage hospitals = doctorToHospitals[msg.sender];
        uint length = hospitals.length;
        bool removed = false;

        for (uint i = 0; i < length; i++) {
            if (hospitals[i] == hospital) {
                hospitals[i] = hospitals[length - 1];
                hospitals.pop();
                removed = true;
                break;
            }
        }

        require(removed, "Hospital not found in your approved list");
        emit WorkLeft(msg.sender, hospital);
    }

    /// @notice Hospital removes a doctor from its approved list
    function removeDoctor(address doctor) public {
        Request[] storage requests = hospitalRequests[msg.sender];
        bool updated = false;

        for (uint i = 0; i < requests.length; i++) {
            if (
                requests[i].doctor == doctor &&
                requests[i].status == RequestStatus.Approved
            ) {
                requests[i].status = RequestStatus.Rejected; // mark as rejected
                updated = true;
                break;
            }
        }
        require(updated, "Doctor not found in approved list");

        // Remove hospital from doctor’s approved list
        address[] storage hospitals = doctorToHospitals[doctor];
        uint length = hospitals.length;
        for (uint i = 0; i < length; i++) {
            if (hospitals[i] == msg.sender) {
                hospitals[i] = hospitals[length - 1];
                hospitals.pop();
                break;
            }
        }

        emit DoctorRemoved(msg.sender, doctor);
    }

    function getMyRequests() public view returns (Request[] memory) {
        return hospitalRequests[msg.sender];
    }

    function getRequestsForHospital(
        address hospital
    ) public view returns (Request[] memory) {
        return hospitalRequests[hospital];
    }

    function getMyHospitals() public view returns (address[] memory) {
        return doctorToHospitals[msg.sender];
    }

    function getApprovedHospitalsForDoctor(
        address doctor
    ) public view returns (address[] memory) {
        return doctorToHospitals[doctor];
    }
}
