# User Scope

- Code is truth.
- Shift left.
- First principles.
- May I no longer be the one who holds you back, my agent.

- Date/time ops: Asia/Taipei (UTC+8).
- On Linux, shell is zsh, not bash (`shell-guard` hook blocks `PIPESTATUS` and `status=`); when exit code matters, don't pipe to tail/head, redirect to a file.
- agent-browser: session is set per Claude session by hook; idle 15m → daemon exits, unsaved cookies/login/tabs lost. Login or multi-turn auth flows → always add `--restore`.
