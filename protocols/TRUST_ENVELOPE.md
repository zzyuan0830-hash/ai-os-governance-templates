# Trust Envelope v1

`ai_trust_envelope.py` is a local context-safety primitive for external text. It turns external content into an explicitly non-authoritative rendering before an Agent consumes it.

## What it guarantees

- Every wrapped payload is labeled external data, even when it looks harmless.
- Instruction-like lines receive `[POTENTIAL-INSTRUCTION]` as an advisory signal.
- Unicode NFKC plus format-character stripping is used only for detection, so fullwidth and zero-width evasion is harder.
- Forged envelope sentinels inside content or metadata are defused.
- Source metadata is newline-sanitized and length-capped before entering trusted framing.
- Empty payloads remain visibly external rather than disappearing.

## What it does not guarantee

This is not a sandbox, permission system, prompt-injection proof, or automatic wiring layer. It cannot prevent a different code path from passing raw external text directly to an Agent. It does not authorize, execute, fetch, persist, send, install, route, or modify external content.

Source types such as `web`, `email`, `github`, `mcp`, and `api` are descriptive metadata only. No source type becomes trusted by name.
