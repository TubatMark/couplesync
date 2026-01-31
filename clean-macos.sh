#!/bin/bash

# ============================================================================
# macOS Metadata File Cleanup Script
# ============================================================================
# This script removes macOS resource fork files (._*) and .DS_Store files
# that are commonly created when copying files to non-HFS+ filesystems.
# 
# Usage: ./cleanup-macos-files.sh [directory]
#   - If no directory is provided, defaults to current directory
#
# Examples:
#   ./cleanup-macos-files.sh              # Clean current directory
#   ./cleanup-macos-files.sh /path/to/dir # Clean specific directory
# ============================================================================

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Default to current directory if no argument provided
TARGET_DIR="${1:-.}"

# Resolve to absolute path
TARGET_DIR=$(cd "$TARGET_DIR" 2>/dev/null && pwd)

if [ -z "$TARGET_DIR" ] || [ ! -d "$TARGET_DIR" ]; then
    echo -e "${RED}Error: Directory '$1' does not exist or is not accessible.${NC}"
    exit 1
fi

echo -e "${BLUE}============================================${NC}"
echo -e "${BLUE}   macOS Metadata File Cleanup Script${NC}"
echo -e "${BLUE}============================================${NC}"
echo ""
echo -e "${YELLOW}Target directory:${NC} $TARGET_DIR"
echo ""

# Count files before deletion
DOT_UNDERSCORE_COUNT=$(find "$TARGET_DIR" -name "._*" -type f 2>/dev/null | wc -l | tr -d ' ')
DS_STORE_COUNT=$(find "$TARGET_DIR" -name ".DS_Store" -type f 2>/dev/null | wc -l | tr -d ' ')

echo -e "${YELLOW}Found:${NC}"
echo -e "  - ${DOT_UNDERSCORE_COUNT} files starting with '._'"
echo -e "  - ${DS_STORE_COUNT} .DS_Store files"
echo ""

TOTAL_COUNT=$((DOT_UNDERSCORE_COUNT + DS_STORE_COUNT))

if [ "$TOTAL_COUNT" -eq 0 ]; then
    echo -e "${GREEN}✓ No macOS metadata files found. Directory is clean!${NC}"
    exit 0
fi

# Ask for confirmation
read -p "Do you want to delete these files? (y/N): " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${YELLOW}Operation cancelled.${NC}"
    exit 0
fi

echo ""
echo -e "${BLUE}Deleting files...${NC}"

# Delete ._ files
if [ "$DOT_UNDERSCORE_COUNT" -gt 0 ]; then
    find "$TARGET_DIR" -name "._*" -type f -delete 2>/dev/null
    echo -e "${GREEN}  ✓ Deleted $DOT_UNDERSCORE_COUNT '._*' files${NC}"
fi

# Delete .DS_Store files
if [ "$DS_STORE_COUNT" -gt 0 ]; then
    find "$TARGET_DIR" -name ".DS_Store" -type f -delete 2>/dev/null
    echo -e "${GREEN}  ✓ Deleted $DS_STORE_COUNT '.DS_Store' files${NC}"
fi

echo ""
echo -e "${GREEN}============================================${NC}"
echo -e "${GREEN}   Cleanup complete! Removed $TOTAL_COUNT files${NC}"
echo -e "${GREEN}============================================${NC}"

