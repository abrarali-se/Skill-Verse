# How we work with git

One rule keeps work from getting lost: **`main` is the only shared branch, and every change reaches it through a pull request.**

## The flow

```
main ──●────────●──────────●─────────   always working, protected
        \      / \        /
         ●──●─●   ●──●───●              short task branches (1–3 days)
        feat/chat-ai   fix/session-time
```

1. **Start from the latest `main`.**
   ```bash
   git switch main
   git pull
   git switch -c feat/short-name
   ```
   Name the branch after the task: `feat/…` for a feature, `fix/…` for a bug, `chore/…` for clean-up.

2. **Commit small and often**, with a message that says what changed:
   `Add pinned messages to the chat`, not `update` or `final`.

3. **Before opening the pull request, bring in what others merged:**
   ```bash
   git fetch origin
   git merge origin/main
   ```
   Fix any conflicts on your computer, run `pnpm lint` and `pnpm typecheck`, then push.

4. **Open a pull request into `main`.** GitHub runs the checks (lint, type check, build) automatically. A teammate reads it and approves.

5. **Merge with "Squash and merge"**, then delete the branch. Everyone runs `git pull` on `main` before starting the next task.

## Never

- Push straight to `main`.
- Merge one person's branch into another's (`saad` into `abrarali`, and so on). Everything goes through `main`.
- Keep a branch alive for weeks. Long branches are where work gets lost.
- Use `git push --force` on a shared branch.

## Turn on protection for `main` (once, on GitHub)

Settings → Branches → Add branch ruleset for `main`:
- Require a pull request before merging (1 approval)
- Require status checks to pass: **CI / check**
- Block force pushes

## If something goes wrong

- **Lost commits?** `git reflog` lists everything your branch pointed to recently. `git switch -c rescue <id>` brings it back.
- **Bad merge, not pushed yet?** `git merge --abort` while it's still in progress.
- **Bad commit already on `main`?** Open a pull request with `git revert <commit>`. Don't rewrite history.
