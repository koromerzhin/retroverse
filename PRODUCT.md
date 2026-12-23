# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary users are individual collectors with large local and remote video game collections who want to centralize, identify, organize, enrich, and preserve their libraries. Secondary audiences (archivists/preservationists and emulator/frontend users) are plausible but not confirmed by the user.

## Product Purpose

RETROVERSE is a desktop companion application that centralizes, organizes, enriches, documents, discovers, and preserves video game collections. It works independently of emulators, frontends, distribution platforms, metadata providers, and operating systems, and complements existing software rather than replacing it. Success means a collector can reliably scan sources, identify games, attach accurate metadata, compute hashes, verify integrity, and keep their collection documented and preservable.

## Positioning

A universal collection companion: one application that sits beside emulators, frontends, and providers, unifying local and remote sources, metadata, hashes, and preservation workflows without locking the user into a single ecosystem.

## Operating Context

Collections may be stored locally or on remote sources accessed over SSH/SFTP. Users work with platform profiles, extension-based detection, recursive folder scanning, ScreenScraper metadata, DAT files (No-Intro/Redump), preservation packs, and an audit log. The app runs as a single desktop instance with a splashscreen and system tray.

## Capabilities and Constraints

Confirmed functionality includes: platform profiles with extension-based detection; local and remote source management (SSH/SFTP); recursive scanning (local + remote) with incremental mtime/size skipping; filename-based game identification (ScummVM mapping); central library view with search, platform/developer/publisher filters, sortable headers; game detail with editable metadata; ScreenScraper integration (hash-first lookup, raw JSON storage, developer/publisher/genre sync); on-demand hash computation (content + archive) per file/game/platform/library; native OS notifications; system tray (KDE-compatible via ksni); single-instance enforcement; referentials (developers, publishers, multilingual genres, classifications); preservation (DAT import, integrity verification, preservation packs, audit log); cover display with offline caching; virtual pagination, filters, favorites, tags, collections, statistics.

Technical constraints: Tauri 2 desktop app (Rust backend, React/TypeScript frontend, Vite); SQLite with bundled rusqlite; additive-only database migrations with auto-backup before migration; ScreenScraper is the only metadata provider (credentials from providers.json, never hardcoded); hashes computed on demand; no in-app toasts (native OS notifications only); all user-facing fields editable and persisted.

Undecided/unknown: offline-first requirements, multi-user or sharing needs, accessibility standard, localization scope beyond existing locales, and whether preservation workflows require network access.

## Brand Commitments

Product name: RETROVERSE. License: GPL-3.0-or-later. Open-source desktop application. (Visual identity, palette, typography, and component system are not defined here.)

## Evidence on Hand

README.md, AGENTS.md, docs/*, and the existing codebase (Tauri/Rust/React app, SQLite migrations, ScreenScraper integration). No user research, testimonials, case studies, or benchmarks are on hand.

## Product Principles

- Independence: complement rather than replace existing tools and providers.
- Data safety: never destroy user data; migrations are additive with automatic backup.
- On-demand work: compute hashes and metadata on demand rather than forcing upfront processing.
- Editability: all user-facing metadata fields are editable and persisted; empty values stay empty.

## Accessibility & Inclusion

No accessibility standard or specific user needs have been established yet. Existing UI uses native controls and keyboard-navigable tables in places, but no formal commitment is recorded.
