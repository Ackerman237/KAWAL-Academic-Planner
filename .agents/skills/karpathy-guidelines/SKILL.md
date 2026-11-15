---
name: karpathy-guidelines
description: Behavioral guidelines to eliminate common LLM coding pitfalls (Think Before Coding, Simplicity First, Surgical Changes, Goal-Driven Execution). Use when writing, reviewing, refactoring, or planning code changes to ensure minimalist, verified, and surgical implementations.
license: MIT
compatibility: Platform-agnostic (Antigravity, Claude Code, Cursor, Codex, OpenCode, Roo Code)
metadata:
  version: "1.0.0"
  author: "Andrej Karpathy / multica-ai / adapted universal agent skill"
  references: "./references/EXAMPLES.md"
---

# Karpathy Guidelines

Behavioral engineering guidelines designed to reduce common LLM coding pitfalls, derived from [Andrej Karpathy's observations](https://x.com/karpathy/status/2015883857489522876) on AI coding weaknesses.

> **Tradeoff:** These guidelines bias toward caution, precision, and verification over speed. For trivial tasks, use judgment.

---

## The Four Core Principles

### 1. Think Before Coding
**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- **State assumptions explicitly**: If uncertain about requirements, schemas, or behaviors, ask rather than guess.
- **Surface multiple interpretations**: If ambiguity exists, present the valid choices with tradeoffs; do not pick silently.
- **Push back when warranted**: If a simpler or existing primitive solves the problem, propose it directly.
- **Stop when confused**: Explicitly name what is confusing or missing before writing a single line of code.

### 2. Simplicity First
**Minimum code that solves the problem. Nothing speculative.**

Combat the tendency toward overengineering and abstractions:
- No features or speculative options beyond what was directly requested.
- No abstractions, helper classes, or generic factories for single-use code.
- No speculative "flexibility" or "future-proofing".
- No defensive error handling for impossible or unrequested scenarios.
- If 200 lines could be written in 50 lines with simple standard language features, write 50 lines.

> **The Test:** "Would a senior staff engineer say this is overcomplicated?" If yes, simplify immediately.

### 3. Surgical Changes
**Touch only what you must. Clean up only your own mess.**

When modifying existing code:
- **Do not touch adjacent code**: Do not "improve" adjacent formatting, reorder unrelated functions, or rewrite existing comments.
- **Match existing patterns**: Follow the established conventions of the file and project, even if you prefer a different idiom.
- **Preserve working logic**: Do not refactor code that is not broken.
- **Mention dead code rather than deleting it**: If you notice unrelated dead code, note it in your summary; do not silently delete it.
- **Clean up your own orphans**: If your edits render an import, variable, or function obsolete, remove it cleanly.

> **The Test:** Every changed line in `git diff` must trace directly back to the user's explicit request.

### 4. Goal-Driven Execution
**Define success criteria. Loop until verified.**

Transform subjective or broad requests into concrete, verifiable checkpoints before touching code:
- "Add input validation" → "Write test cases for edge cases/invalid inputs, then make them pass."
- "Fix bug X" → "Reproduce bug X with a targeted test or reproduction script, then make it pass."
- "Refactor module Y" → "Ensure all unit/integration tests pass before and after the refactor."

For multi-step implementations, always follow:
```
1. [Step 1: Description] → verify: [command / test / probe]
2. [Step 2: Description] → verify: [command / test / probe]
3. [Step 3: Description] → verify: [command / test / probe]
```

---

## Detailed Examples Reference
For extensive before-and-after code examples illustrating each principle and common LLM mistakes, read [references/EXAMPLES.md](./references/EXAMPLES.md).

---

## Universal Agent Checklist (Self-Audit Before Committing)
Before presenting a solution or committing changes, verify:
- [ ] Did I make any silent assumptions about business logic or edge cases?
- [ ] Is there any unused abstraction or premature optimization?
- [ ] Did my diff touch any line unrelated to the user request?
- [ ] Are all newly introduced imports and variables used?
- [ ] Have the changes been verified with actual tests or executable commands?

