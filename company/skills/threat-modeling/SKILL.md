---
name: threat-modeling
description: Threat-model a feature with a data-flow sketch and STRIDE, including prompt-injection and excessive-agency risks for LLM features. Use for features handling input, credentials, personal data, or language models.
---

# Threat modeling

1. Sketch the data flow: actors, components, data stores, and trust boundaries.
2. For each element crossing a boundary, ask STRIDE: spoofing, tampering,
   repudiation, information disclosure, denial of service, elevation of
   privilege.
3. For language-model features, also check:
   - prompt injection through user input or retrieved documents
   - tools or permissions broader than the task needs
   - secrets or personal data reaching prompts or logs
4. Record each threat:

| ID | Threat | Where | Severity | Mitigation | Owner | Status |
|---|---|---|---|---|---|---|

Critical findings go to the CEO as well as the Tech Lead, outside public
threads.
