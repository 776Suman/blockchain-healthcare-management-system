// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @notice Wallet-based permission registry; never put medical information on-chain.
contract PatientConsent {
    mapping(address => mapping(address => uint64)) private expiry;

    event ConsentGranted(address indexed patient, address indexed doctor, uint64 expiresAt, uint256 timestamp);
    event ConsentRevoked(address indexed patient, address indexed doctor, uint256 timestamp);
    event ConsentChecked(address indexed patient, address indexed doctor, bool granted, uint256 timestamp);

    function grantConsent(address doctor, uint64 expiresAt) external {
        require(doctor != address(0) && doctor != msg.sender, "Invalid doctor");
        require(expiresAt > block.timestamp, "Expiry must be in future");
        expiry[msg.sender][doctor] = expiresAt;
        emit ConsentGranted(msg.sender, doctor, expiresAt, block.timestamp);
    }

    function revokeConsent(address doctor) external {
        require(expiry[msg.sender][doctor] != 0, "No consent");
        delete expiry[msg.sender][doctor];
        emit ConsentRevoked(msg.sender, doctor, block.timestamp);
    }

    function checkConsent(address patient, address doctor) public view returns (bool) {
        return expiry[patient][doctor] > block.timestamp;
    }

    function consentDetails(address patient, address doctor) external view returns (bool granted, uint64 expiresAt) {
        return (checkConsent(patient, doctor), expiry[patient][doctor]);
    }

    /// @notice The caller is the doctor. Records both allowed and denied checks.
    /// @dev This records a check, not disclosure or access to a medical record.
    function verifyConsent(address patient) external returns (bool granted) {
        require(patient != address(0) && patient != msg.sender, "Invalid patient");
        granted = checkConsent(patient, msg.sender);
        emit ConsentChecked(patient, msg.sender, granted, block.timestamp);
    }
}
