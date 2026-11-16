# Judge usability verification

## Automated unaided judge-task run

The browser suite exercises the same entry points a judge receives, without a
team member steering the browser. It covers completed and fresh judge entry,
source/citation inspection, reconstruction, review, handover readiness,
successor continuation, permission changes, empty/error states, repeated actions,
mobile layouts, keyboard-visible controls and bounded axe checks.

This is stronger evidence than a scripted screenshot review, but it is not called
an independent human usability study. Automated success cannot measure whether a
new person understands terminology, hesitates or needs verbal help.

Final execution on 16 November 2026 passed 49/49 PostgreSQL-backed browser
journeys in 10.6 minutes. The complete fresh source-to-validated-handover journey
passed in 3.5 minutes. The run included repeated judge entries, explicit failure
and retry states, source upload/replacement, permission loss, closure blockers,
390/768/1440-pixel layouts, both themes, keyboard navigation and bounded axe
checks. Exact environment and limitations are recorded in
`round3-final-verification.json`.

## Human observation protocol

Before submission, ask at least five consenting people unfamiliar with INHERIA to
open a private window and attempt these tasks without explanation:

1. Enter the completed judge workspace and find the evidence for one responsibility.
2. Identify the current owner and the next unresolved action.
3. Enter a fresh handover, run reconstruction and review one cited candidate.
4. Determine why closure is blocked and navigate to the corrective action.
5. On a phone-width window, switch role and locate the successor continuation plan.

Record completion without help, time, assistance, confusion and the resulting
fix. Do not report a participant as successful if the facilitator explained the
interface. The release target is at least four of five completing their assigned
main task without facilitator help, with every blocking issue fixed and retested.
