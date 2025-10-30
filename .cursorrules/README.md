# Cursor Rules

This directory contains Cursor IDE configuration files that help Cursor understand your project's conventions and preferences.

## Usage

To use these rules with Cursor:

1. Copy `sample.cursorrules` to the root directory as `.cursorrules`:
   ```bash
   cp .cursorrules/sample.cursorrules .cursorrules
   ```

2. Or manually create `.cursorrules` in the project root with the content from `sample.cursorrules`

3. Cursor will automatically read the `.cursorrules` file from the project root

## Customization

Edit the `.cursorrules` file in the root directory to customize:
- Code style preferences
- Project-specific patterns
- Common snippets
- Documentation standards
- Any other project conventions

## Files

- `sample.cursorrules` - Template with project-specific rules for this NMYSG project
- `README.md` - This file

Note: Cursor reads `.cursorrules` from the project root, not from this directory. This directory is just for storing templates and samples.
