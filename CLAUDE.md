# Instructions for Claude

This file is public, like the rest of this repository. Never put secrets or private details in it.

`AGENTS.md` has the same rules for other AI assistants, such as ChatGPT. If you change a rule, change it in both files.

## Pull requests

James has given permission for Claude to merge its own pull requests to `main` without asking first, once the tests pass (`npm test`).

After merging, check that Cloudflare Pages published the change successfully, and tell James what was merged.

## New pages

For a week note, keep `date` as the Monday of the week and set `publishDate` to the day it first goes live. Keep both dates when editing.

When you add a new page, put `date: "YYYY-MM-DD"` (the day it was made) in its front matter. Pages with a date are listed under "Latest updates" on the home page. Leave the date off pages that should not be listed, such as "thank you" and result pages.
