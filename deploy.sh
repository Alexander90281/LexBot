#!/usr/bin/env bash
# Deploy script for the VPS.

git pull

BUILD_VERSION=$(git rev-parse HEAD)

echo "$(date --utc +%FT%TZ): Releasing new bot version. $BUILD_VERSION"

echo "$(date --utc +%FT%TZ): Running build..."

podman-compose down
podman-compose build

echo "$(date --utc +%FT%TZ): Launching bot..."

podman-compose up -d --no-deps

sleep 1

podman-compose logs
