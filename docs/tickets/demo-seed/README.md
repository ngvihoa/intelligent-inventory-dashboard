# Demo seed plan v1

[Approved seed spec](../demo-inventory-seed.md) at 5ef6f68. Deliver in PR #14 against ticket-3. Each ticket includes its own focused tests and one or more small commits. Run acceptance checks before starting dependent work.

| Ticket | Blocked by | Ticket content SHA-256 |
| --- | --- | --- |
| [S1 — Isolate the test profile](S1.md) | None | 400d63a95b80d8c4751ecab1b8d8e4731aae2552c17f5038c136d89779b331ef |
| [S2 — Validate the Vietnamese catalog offline](S2.md) | None | b8c828b60567556f1438d25d7e693c653bf0508ede1801717b4885466782b5a7 |
| [S3 — Provision demo dealerships and access](S3.md) | S1 | 6e2aabd87aa68b8a2f34746b25fb2951a8caa0a2d1fea6557768d3da583e3945 |
| [S4 — Store vehicle and Trim details](S4.md) | S1 | ccce761f1209aa01f856ee9b230a0ea5f9c2a68945060bc3ed05608d1d975310 |
| [S5 — End active signals at sale](S5.md) | S4 | 487bbb42b912b01025397b6904a6f1d6fa0beb223653f5adc2fdef6be623b575 |
| [S6 — Generate realistic stock and photo plans](S6.md) | S2, S3 | f45d9be257c931de81d42e96864875b51efb735bcd2cbd7af2d8e4108300c7ce |
| [S7 — Run and safely reset the demo profile](S7.md) | S4, S6 | ec5bc77f638f68838b457fb67e360026a61a5854e91cf31392989f74f7bd6698 |
| [S8 — Verify and document the demo workflow](S8.md) | S5, S7 | 0742598794f34441182e9daf0f8ddc4a627db7ce3a2cb9184c7b12b86000be40 |
