# Credentials

Use the environment template; never commit `.env` files or service-account keys. Firebase Web identifiers are public client configuration. Firebase Admin credentials, MongoDB URI and the optional initial administrator password are server-only.

Use an independently owned Firebase identity project and matching project safeguards. Authentication emulator runs require a local `demo-*` project. Production uses ADC or the paired Admin credential fields. Key files should remain outside the repository.

MongoDB is required for all business records and GridFS. No credentials from the AttendQR reference are reused. Application errors and migration reports do not expose connection strings, private keys or document bodies. Initial administrator passwords are only used for new identities, never printed and never reset on a setup rerun.

This phase changes local application code and provides migration tooling; it does not create Atlas projects, change network access, rotate credentials, deploy Firebase rules or migrate production data.
