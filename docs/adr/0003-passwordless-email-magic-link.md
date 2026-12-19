# Authenticate managers with passwordless email links

**Status: superseded by ADR 0004.**

Managers enter an email address and follow a one-time sign-in link sent to that mailbox. Create or invite manager identities through seed/admin setup and disable public self-registration, so knowing an email address does not grant dealership access. Use a local email catcher such as Mailpit for the demo and an email delivery adapter for a real deployment. This avoids password creation and reset flows in the challenge, at the cost of depending on mailbox access for every sign-in; the adapter can later use a dealership's identity provider if enterprise SSO is required.
