// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract PatientConsent {
    mapping(address => mapping(address => bool)) private consent;
    mapping(address => address[]) private doctors;
    mapping(address => mapping(address => bool)) private knownDoctor;

    event ConsentGranted(address indexed patient, address indexed doctor, uint256 timestamp);
    event ConsentRevoked(address indexed patient, address indexed doctor, uint256 timestamp);

    // The patient is msg.sender. The backend signer must therefore be the patient's wallet.
    function giveConsent(address doctor) external {
        require(doctor != address(0), "Invalid doctor");
        consent[msg.sender][doctor] = true;
        if (!knownDoctor[msg.sender][doctor]) {
            doctors[msg.sender].push(doctor);
            knownDoctor[msg.sender][doctor] = true;
        }
        emit ConsentGranted(msg.sender, doctor, block.timestamp);
    }

    // Revoke all doctors currently authorized by this patient.
    function revokeConsent() external {
        address[] storage patientDoctors = doctors[msg.sender];
        for (uint256 i = 0; i < patientDoctors.length; i++) {
            address doctor = patientDoctors[i];
            if (consent[msg.sender][doctor]) {
                consent[msg.sender][doctor] = false;
                emit ConsentRevoked(msg.sender, doctor, block.timestamp);
            }
        }
    }

    // A doctor checks their own access to the supplied patient's records.
    function checkConsent(address patient) external view returns (bool) {
        return consent[patient][msg.sender];
    }
}
