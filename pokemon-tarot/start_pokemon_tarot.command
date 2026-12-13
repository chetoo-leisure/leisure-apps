#!/bin/zsh
cd "$(dirname "$0")"
open "http://localhost:8788" &
python3 tarot_server.py
