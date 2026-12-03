#!/bin/bash
set -e

echo "Installing dependencies..."
npm install

echo "Building project..."
npm run build

echo "Running linter..."
npm run lint

echo "Running tests..."
npm test

echo "✅ All checks passed!"
