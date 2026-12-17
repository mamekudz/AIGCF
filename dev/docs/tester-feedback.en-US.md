# First-installation feedback form

Revision 1, December 17, 2026. **Blank template, not an actual test result.** Copy this file for each attempt. Use the IDs and decision rules in the [checklist](tester-checklist.en-US.md). Leave unknown values as `not recorded`; do not fill in expected values as observed results. Keep filled reports locally/private until a return channel is agreed.

## Attempt and environment

- Non-identifying attempt ID / date:
- First attempt or retry (previous report ID):
- AIGCF version / `release.json` set ID:
- Observed release.json SHA-256 / matches trusted value:
- Observed install.py SHA-256 / matches trusted value:
- OS and version / CPU architecture / shell:
- Node / npm / Python versions:
- Previous AIGCF/Bolo experience; any part in preparing this set:
- Target was new, outside a checkout, writable without elevation? Path contained spaces? (No personal path needed.)
- npm dependency access available? Cache fresh / existing / unknown:
- Checklist and installation guide revision; any other material used:
- Optional approximate time spent / time lost to blockers (no deadline):

## Check results

Use PASS / FAIL / BLOCKED / NOT RUN. Add observed values, exit codes and sanitized evidence references; do not enter PASS in advance.

| ID | Status | Observed result / evidence / assistance |
| --- | --- | --- |
| A1 Environment | | |
| A2 Package verification | | |
| A3 Installation | | |
| A4 Default double run | | |
| A5 Saved evidence | | |
| A6 Saved replay verification | | |
| A7 Existing-target rejection | | |
| A8 Understanding and report | | |

- Run summary: `verified`, `reproducible`, `stopReason`, `result.solved`:
- Actual result metrics (copy the result fields; ticks, inputs/observations, losses, simulation time):
- Run manifest engine ID / platform / runtime versions:
- `verification.json`: `first.valid` / `repeat.valid`:
- Saved replay check: exit code / `verification.valid`:
- Evidence files present: result / replay / repeat-replay / verification / manifest:
- Differences from baseline, including unexplained differences:

## Understanding and usability

1. Where did you find the result and saved replay? What do they tell you?
2. What is the difference between `verified` and `reproducible`? Does either prove success on other levels or platforms?
3. Which instruction, term, expected output, or error was unclear? Cite its heading or check ID and suggest an improvement.
4. What help, additional instructions, commands, or manual changes did you need? Write `none` only if none were used.

## Problem, question or suggestion (repeat per item)

- Type: bug / installation question / unclear instruction / suggestion:
- Related check ID and short title:
- Impact: blocks installation or run / requires help / minor friction:
- Exact steps and command (replace personal path components):
- Expected result / actual result / exit code / error excerpt:
- Reproduces always / sometimes / not retried:
- Workaround or assistance, who performed it by role, and result:
- Evidence references; redactions made:

## Review record

- Tester assessment: completed independently / completed with help / stopped:
- Original files retained locally? Sanitized excerpts prepared? Any sensitive data omitted?
- Maintainer decision: **pending** (accepted independent installation / technically working with assistance / not accepted):
- Reviewer role / review date / scope (set and platform):
- Unresolved blockers or discrepancies / local task IDs:
- Required change / responsible role / retry conditions and next report ID:

No name, email address, public post, or publication consent is required by this form. Do not paste credentials, private addresses or full machine paths. Do not attach game archives. Keep originals unchanged; provide original diagnostic artifacts only through the separately agreed private channel when needed. This form does not send anything.
