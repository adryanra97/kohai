---
name: test-driven-development
description: Write a failing test first, make it pass, then refactor. Use when implementing a feature or fixing a bug.
---

# Test-driven development

For each acceptance criterion:

1. **Red:** write a test that expresses the criterion. Run it and confirm it
   fails for the expected reason.
2. **Green:** write the smallest change that makes it pass.
3. **Refactor:** clean up with all tests still passing.

For a bug: first write a test that reproduces it, then fix.

Report in the pull request which tests map to which acceptance criteria. A test
that passed before your change proves nothing about it.
