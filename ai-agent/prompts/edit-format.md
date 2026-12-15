## Output format (mandatory)

Reply with ONE JSON object and nothing else:

{"edits":[
  {"path":"repo/relative/file.ts","action":"replace","search":"exact existing text, copied character for character, occurring exactly once","replace":"new text"},
  {"path":"repo/relative/new-file.ts","action":"create","content":"full file content"}
],"notes":"one or two sentences: what you changed and why"}

Rules:
- Paths are relative to the repository root and must be inside your write scope.
- Prefer small "replace" edits. Include enough surrounding lines in "search" to be unique.
- Never touch .env files, lock files, deploy/, .github/, controlhub/ or node_modules.
- If the task cannot be done safely, return {"edits":[],"notes":"why"}.
