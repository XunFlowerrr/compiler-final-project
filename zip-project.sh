#!/usr/bin/env zsh
# Zips the project for submission.
# Excludes: .git, .venv, .vscode, build/, node_modules/, __pycache__, .DS_Store
# Keeps:    dist/  (pre-built macOS binary)

OUT="compiler-final-project.zip"
rm -f "$OUT"

zip -r "$OUT" . \
  --exclude ".git/*" \
  --exclude ".venv/*" \
  --exclude ".vscode/*" \
  --exclude "build/*" \
  --exclude "**/node_modules/*" \
  --exclude "**/__pycache__/*" \
  --exclude "**/*.pyc" \
  --exclude "**/*.pyo" \
  --exclude ".DS_Store" \
  --exclude "$OUT"

echo "Created $OUT ($(du -sh "$OUT" | cut -f1))"
