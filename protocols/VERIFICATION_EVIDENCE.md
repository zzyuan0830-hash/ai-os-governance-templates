# Verification Evidence v1

Status: LOCAL IMPLEMENTATION CANDIDATE

`ai_verify.py` is an AI-OS-native, stdlib-only primitive for binding verification results to the exact Git working-tree content that was tested. It is deliberately not a gstack installation, hook, router, or Skill.

## Contract

- `fingerprint`: SHA-256 over tracked plus non-ignored untracked file paths/content; ignored scratch and `.git` state do not participate.
- `run --label <lane> -- <command>`: records command, exit code, start/end fingerprint, whether the command changed state, UTC time, duration, and a local log path.
- `check --label <lane>` returns `FRESH`, `STALE`, `FAILED`, or `MISSING`.
- A successful run is `FRESH` only when it did not mutate the fingerprint during verification and current content still matches the recorded fingerprint.
- Evidence is local by default under `~/.local/state/ai-os/verification/`; files/directories are owner-only. No network or external provider is used.

## Boundaries

This is evidence, not authorization and not a universal completion gate. It does not change Human Gates, Router behavior, Skill lifecycle, runtime permissions, or project state. It does not hash ignored files, Git metadata, external databases, services, generated runtime state, or secrets outside the repository. Projects needing those must declare separate verification evidence.

The primitive intentionally favors correctness and simplicity over gstack's optimized temporary-index fingerprint. Large-repository performance should be measured before making it a mandatory hot-path hook.
