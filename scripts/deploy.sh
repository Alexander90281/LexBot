#!/usr/bin/env bash
# Deploy script for the VPS.

git pull

BUILD_VERSION=$(git rev-parse HEAD)

echo "$(date --utc +%FT%TZ): Releasing new bot version. $BUILD_VERSION"

echo "$(date --utc +%FT%TZ): Running build..."

echo "$(date --utc +%FT%TZ): Scaling old process down..."
forever stopall

sleep 1

echo "$(date --utc +%FT%TZ): Launching bot..."
forever start $BOT_PATH/showdown-chatbot
