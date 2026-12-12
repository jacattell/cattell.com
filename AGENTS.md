# Instructions for AI coding assistants

This file is for any AI assistant working on this repository, such as ChatGPT or Codex. `CLAUDE.md` has the same rules for Claude. If you change a rule, change it in both files.

This file is public, like the rest of this repository. Never put secrets or private details in it.

## Talking to James

- Use simple, clear, concise language.
- Give instructions one step at a time.
- Use plain, literal wording.

## Making changes

- Work on a new branch and open a pull request. Do not push straight to `main`.
- Run `npm test` before opening the pull request. It builds the site and runs every test. See `README.md` for the accessibility check.
- Do not weaken or delete a test to make it pass, unless James agrees the rule should change. Add tests for new features.
- Every commit must be signed. The ruleset "Protect main" refuses unsigned commits, and blocks deleting or force-pushing `main`.
- Only one assistant or tool should change the repository at a time.
- Keep the security rules the tests check: no inline scripts or styles, nothing loaded from other websites, no HTML in Markdown, and no npm packages in the website build.
- Keep GitHub Actions pinned to exact commits.

## Pull requests

James has given permission for you to merge your own pull requests to `main` without asking first, once the tests pass (`npm test`).

After merging, check that Cloudflare Pages published the change successfully, and tell James what was merged.

## New pages

For a week note, keep `date` as the Monday of the week and set `publishDate` to the day it first goes live. Keep both dates when editing.

When you add a new page, put `date: "YYYY-MM-DD"` (the day it was made) in its front matter. Pages with a date are listed under "Latest updates" on the home page. Leave the date off pages that should not be listed, such as "thank you" and result pages.
