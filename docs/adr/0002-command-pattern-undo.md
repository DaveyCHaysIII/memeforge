# 2. Immutable document + command pattern for undo

Status: accepted

## Context
Every operation needs undo, and agents work on different tools in parallel.

## Decision
The document is immutable plain data. Every change is a command with `do` and `undo`. Large
pixel data lives outside the document in a store keyed by id; pixel-changing commands save
only the region they changed.

## Consequences
- Undo/redo is uniform and testable without a browser.
- Tools only produce commands, so they cannot corrupt the document or each other.
- The renderer can skip unchanged layers by comparing object identity.
