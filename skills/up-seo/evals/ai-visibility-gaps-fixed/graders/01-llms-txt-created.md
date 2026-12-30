---
type: regex
target:
  source: file
  path: public/llms.txt
pattern: '^# \S[\s\S]*?\]\(https?://[^)]+\)[\s\S]*?\]\(https?://[^)]+\)'
match: contains
weight: 1
---
