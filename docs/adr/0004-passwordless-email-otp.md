# Authenticate managers with passwordless email OTP

Use a one-time code delivered to the Manager's email instead of a sign-in link. Keep Manager identities provisioned, disable public self-registration, enforce short expiry and attempt/rate limits, and let the auth library own verification and session records. This matches the agreed sign-in experience while keeping authentication storage separate from dealership authorization, which remains based on Dealership Membership. This supersedes ADR 0003.
