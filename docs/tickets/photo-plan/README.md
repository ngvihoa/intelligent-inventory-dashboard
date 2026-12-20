# Demo photo plan v1

[Approved R2 spec v1](../demo-photos.md). Keep PR #14 in draft. Deliver each ticket in one or more focused commits with its checks before dependent work. Hashes use LF endings.

| Ticket | Depends on | SHA-256 |
| --- | --- | --- |
| [P1 Prepare reusable source images](P1.md) | None | cd537e53adfc7ffd2297886c6546fa95c7116f60a64a279462e23da41962e1b1 |
| [P2 Allocate zero to two photos](P2.md) | None | 756a9ee21f70e2ecb8cbe06e6b0ed4a8846b296efe9de1670f79e608ef510a9b |
| [P3 Generate local WebP files](P3.md) | P1, P2 | 8fed749d37828b32414a6afa9be263a0f539a16f1bbd303e5ea30413ea6a3b34 |
| [P4 Synchronize demo photo records](P4.md) | P3 | 5a9f7a6805a5bca247b748477cd203a145ed0021bce4ba59a694fb0c4d842743 |
| [P5 Add private R2 storage](P5.md) | P3 | 13a097e3bb3a32d235b22ada9b9c9f307acbcf9ff82a159f63aadb346e32e632 |
| [P6 Authorize image access](P6.md) | P4, P5 | c1cec1917e4c76a2f6b325879237df3aeb60e285fc51e8d98c5f6397562c8c40 |
| [P7 Verify both profiles and document setup](P7.md) | P6 | e2e88697cd4c78aa973fc470a1a60dff5bd2a867b12e41a571600319e7378515 |
