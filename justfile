set shell := ["bash", "-euo", "pipefail", "-c"]
set positional-arguments := true

[private]
default:
    @just --list

# Start a new essay; without tags, choose them from a list
[no-exit-message]
essay *tags:
    @node scripts/new.ts essay "$@"

# Start a new note
[no-exit-message]
note *tags:
    @node scripts/new.ts note "$@"

# Start a new judgement
[no-exit-message]
claim *tags:
    @node scripts/new.ts claim "$@"

# Timestamp a finished file or one <Sealed> fragment; without a target, choose from a list
[no-exit-message]
[arg("target", help="Entry number or file")]
[arg("fragment", help="id of a <Sealed> block")]
seal target="" fragment="":
    @node scripts/seal.ts {{ if target == "" { "" } else { '"$@"' } }}

# List the tags, how often each is used and what it covers
[no-exit-message]
tags:
    @node scripts/tags.ts

# Write with live reload; drafts are visible
dev:
    @pnpm dev

# Build and serve the finished site, search included
preview:
    @pnpm build && pnpm preview

# Format, lint, type-check and test
check:
    @pnpm check
