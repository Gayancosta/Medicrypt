// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract AppointmentManager {
    enum Status {
        Pending,
        Accepted,
        Declined
    }

    struct Appointment {
        address patient;
        address doctor;
        address hospital; // NEW
        string date;
        string time;
        string reason;
        Status status;
        bool isCanceled;
    }

    mapping(address => mapping(address => bool)) public doctorPatientMap;
    mapping(address => address[]) public patientsByDoctor;
    mapping(address => bytes32[]) public appointmentsByPatient;
    mapping(bytes32 => Appointment) public appointments;
    mapping(address => bytes32[]) public appointmentsByDoctor;

    event AppointmentCreated(
        bytes32 indexed appointmentId,
        address indexed patient,
        address indexed doctor,
        address hospital, // NEW
        string date,
        string time,
        string reason
    );

    event AppointmentResponded(bytes32 indexed appointmentId, bool accepted);
    event AppointmentCanceled(bytes32 indexed appointmentId);

    function createAppointment(
        address doctor,
        address hospital, // NEW parameter
        string memory date,
        string memory time,
        string memory reason
    ) public {
        bytes32 appointmentId = keccak256(
            abi.encodePacked(
                msg.sender,
                doctor,
                hospital, // include hospital in id
                date,
                time,
                reason,
                block.timestamp
            )
        );

        Appointment memory appt = Appointment({
            patient: msg.sender,
            doctor: doctor,
            hospital: hospital, // store hospital
            date: date,
            time: time,
            reason: reason,
            status: Status.Pending,
            isCanceled: false
        });

        appointments[appointmentId] = appt;
        appointmentsByPatient[msg.sender].push(appointmentId);
        appointmentsByDoctor[doctor].push(appointmentId);

        if (!doctorPatientMap[doctor][msg.sender]) {
            doctorPatientMap[doctor][msg.sender] = true;
            patientsByDoctor[doctor].push(msg.sender);
        }

        emit AppointmentCreated(
            appointmentId,
            msg.sender,
            doctor,
            hospital, // emit hospital
            date,
            time,
            reason
        );
    }
    function getPatientsByDoctor(
        address doctor
    ) public view returns (address[] memory) {
        return patientsByDoctor[doctor];
    }

    function getAppointmentIdsByPatient(
        address patient
    ) public view returns (bytes32[] memory) {
        return appointmentsByPatient[patient];
    }

    function getAppointmentsByPatient(
        address patient
    ) public view returns (Appointment[] memory) {
        bytes32[] storage ids = appointmentsByPatient[patient];
        Appointment[] memory result = new Appointment[](ids.length);
        for (uint i = 0; i < ids.length; i++) {
            result[i] = appointments[ids[i]];
        }
        return result;
    }

    function getAppointmentsByDoctor(
        address doctor
    ) public view returns (bytes32[] memory, Appointment[] memory) {
        bytes32[] storage ids = appointmentsByDoctor[doctor];
        Appointment[] memory result = new Appointment[](ids.length);

        for (uint i = 0; i < ids.length; i++) {
            result[i] = appointments[ids[i]];
        }

        return (ids, result);
    }

    function respondToAppointment(bytes32 appointmentId, bool accepted) public {
        Appointment storage appt = appointments[appointmentId];
        require(appt.doctor == msg.sender, "Only assigned doctor can respond");
        require(appt.status == Status.Pending, "Already responded");
        require(!appt.isCanceled, "Appointment canceled");

        appt.status = accepted ? Status.Accepted : Status.Declined;

        emit AppointmentResponded(appointmentId, accepted);
    }

    function cancelAppointment(bytes32 appointmentId) public {
        Appointment storage appt = appointments[appointmentId];
        require(appt.patient == msg.sender, "Only patient can cancel");
        require(!appt.isCanceled, "Already canceled");

        appt.isCanceled = true;
        emit AppointmentCanceled(appointmentId);
    }

    // Fixed cancel by doctor function:
    function cancelAppointmentAsDoctor(address patient, uint index) public {
        require(index < appointmentsByPatient[patient].length, "Invalid index");

        bytes32 appointmentId = appointmentsByPatient[patient][index];
        Appointment storage appt = appointments[appointmentId];

        require(appt.doctor == msg.sender, "Only assigned doctor can cancel");
        require(!appt.isCanceled, "Already canceled");

        appt.isCanceled = true;

        emit AppointmentCanceled(appointmentId);
    }
}
