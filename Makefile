ifneq (,$(wildcard .env))
include .env
export
endif

SHELL := /bin/bash

.PHONY: dev postgres-up backend-dev frontend-dev test backend-test frontend-test build backend-build frontend-build up down logs

dev: postgres-up
	@trap 'kill 0' INT TERM; \
	(cd backend && mvn spring-boot:run) & \
	(cd frontend && npm run dev) & \
	wait

postgres-up:
	docker compose up -d --wait postgres

backend-dev: postgres-up
	cd backend && mvn spring-boot:run

frontend-dev:
	cd frontend && npm run dev

test: backend-test frontend-test

backend-test:
	cd backend && mvn test

frontend-test:
	cd frontend && npm run test --if-present

build: backend-build frontend-build

backend-build:
	cd backend && mvn -DskipTests package

frontend-build:
	cd frontend && npm run build

up:
	docker compose up -d

down:
	docker compose down

logs:
	docker compose logs -f
