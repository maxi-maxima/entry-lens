# Security

`entry-lens` reads `package.json` and checks local file existence. It does not execute package code, install dependencies, or contact registries.

## Reporting

Please report security issues through a private GitHub advisory when available, or contact the maintainer directly.

## Scope

Security-relevant issues include:

- executing package code during scans
- reading files outside the requested package root
- sending package metadata over the network
- materially misleading results for documented entry shapes

Unsupported package entry edge cases are normal bugs unless they create materially misleading security output.
