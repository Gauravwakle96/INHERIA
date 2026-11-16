# Public credential incident response

An API credential was accidentally added to the public README. It must be treated
as compromised even if provider usage cannot be observed.

Completed repository response:

- removed the credential from the working tree;
- added explicit guidance against sharing provider credentials;
- scanned the current tracked tree for credential-shaped strings;
- rewrote the affected public Git history and force-updated the branch;
- recorded this incident without repeating the credential value.

Provider-side action:

- provider-side revocation was explicitly declined by the user for this release;
- because the value was public, the credential must still be treated as exposed;
- create a replacement only if AI chat is still required;
- save the replacement through INHERIA's encrypted organisation settings;
- never place it in Git, documentation, screenshots, chat transcripts or forms.

Repository cleanup cannot revoke a provider credential. Provider-side revocation
is the authoritative containment step.
