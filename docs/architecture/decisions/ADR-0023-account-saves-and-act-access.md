# ADR-0023 — Account saves and act access

Status: **ACCEPTED** (instructor request, 2026-11-26).

## Context

Students need to continue the same solo expedition across class and homework.
The instructor needs to release later acts separately and prepare demonstrations.

## Decision

Require a verified Google account for play. The server uses Google's account
identifier as the save key and checks the verified email against an instructor
address supplied in server configuration. Students begin with Act I and can
resume their only expedition after creating their character. The instructor
can grant access through a later act for each signed-in student. Granting
access leaves the station prerequisites in place.

Instructor previews use a temporary save. The classroom server stores account
saves, access and sessions in SQLite. The browser checks progress through the
simulation and the server rejects saves that go beyond the account's act grant.

## Consequences

This supersedes browser-only saves in [ADR-0022](ADR-0022-solo-expeditions.md)
and the nickname-only rule for classroom sign-in. The server needs persistent
storage and Google OAuth credentials. Students need a network connection to
sign in and sync their save. The only data collected from Google are a stable
account identifier and verified email. See [account setup](../../../app/README.md#google-sign-in-and-class-access).
