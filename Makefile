.DEFAULT_GOAL := help

PNPM ?= pnpm

.PHONY: help install fmt fmt-check lint test test-unit test-integration build ci clean dev dev-all supabase-start secrets-github

help:
	@echo "Clawpid — common tasks"
	@echo ""
	@echo "  make install          Install JS dependencies (pnpm)"
	@echo "  make fmt              Format with Prettier"
	@echo "  make fmt-check        Check formatting"
	@echo "  make lint             ESLint"
	@echo "  make test             Vitest (unit)"
	@echo "  make test-unit        Same as test"
	@echo "  make test-integration Integration tests (not wired yet)"
	@echo "  make build            next build"
	@echo "  make ci               fmt-check, lint, test, build"
	@echo "  make clean            Remove .next and coverage"
	@echo "  make dev              next dev (turbopack)"
	@echo "  make dev-all          Local Supabase + next dev (single command)"
	@echo "  make supabase-start   Local Supabase via dlx CLI"
	@echo "  make secrets-github   Push .env.local keys to GitHub Actions secrets (gh CLI)"

install:
	$(PNPM) install

fmt:
	$(PNPM) fmt

fmt-check:
	$(PNPM) fmt:check

lint:
	$(PNPM) lint

test:
	$(PNPM) test

test-unit: test

test-integration:
	@echo "No integration test target yet — add Playwright or similar."
	@exit 0

build:
	$(PNPM) build

ci: fmt-check lint test build

clean:
	rm -rf .next out coverage

dev:
	$(PNPM) dev

dev-all:
	$(PNPM) run dev:all

supabase-start:
	$(PNPM) run supabase -- start

secrets-github:
	@test -f .env.local || (echo "Create .env.local first (see .env.example)." && exit 1)
	$(PNPM) secrets:github .env.local
