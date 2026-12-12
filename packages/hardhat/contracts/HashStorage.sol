// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @notice First registration of each SHA-256 digest. Files stay with their holders.
contract HashStorage {
    // A record occupies one 256-bit storage slot.
    struct Record {
        address registrant;
        uint48 registeredAt;
        uint48 blockNumber;
    }

    mapping(bytes32 => Record) private records;
    uint256 public totalRecords;

    event HashRegistered(
        bytes32 indexed digest,
        address indexed registrant,
        uint48 registeredAt
    );

    function registerHash(bytes32 digest) external {
        require(digest != bytes32(0), "Empty digest");
        require(records[digest].registrant == address(0), "Already registered");

        uint48 registeredAt = uint48(block.timestamp);
        records[digest] = Record(msg.sender, registeredAt, uint48(block.number));
        totalRecords++;
        emit HashRegistered(digest, msg.sender, registeredAt);
    }

    /// @return An all-zero record if this digest has never been registered.
    function getRecord(bytes32 digest) external view returns (Record memory) {
        return records[digest];
    }
}
