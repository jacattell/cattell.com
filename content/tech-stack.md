---
title: "How this website is built"
date: "2026-12-08"
description: "The tools and services behind cattell.com, why I chose them, and how the website was built."
lede: "This website is made of plain files, built by Hugo and hosted by Cloudflare. Here is how it all fits together, and how I built it."
---

## In short

- [Hugo](https://gohugo.io/) turns Markdown files into web pages.
- [Cloudflare Pages](https://pages.cloudflare.com/) hosts the pages.
- Two small [Cloudflare Workers](https://workers.cloudflare.com/) run the only code: the contact and feedback forms, and my private week notes editor.
- [GitHub](https://github.com/jacattell/cattell.com) holds all the code and words. Every change is tested before it goes live.
- I built it with [Claude Code](https://www.anthropic.com/claude-code), an AI coding assistant.

The code is open. You can read all of it on [GitHub](https://github.com/jacattell/cattell.com).

## What I wanted

I set myself 4 rules:

1. **Security first.** Keep the parts that run code small, and separate from the website.
2. **Accessible to everyone.** Meet [WCAG 2.2](https://www.w3.org/TR/WCAG22/) at level AA, and check it on every change.
3. **Light and fast.** Small pages, no tracking cookies, nothing loaded from other websites unless it has to be.
4. **Easy to change.** Writing a week note should be as simple as writing a text file.

## The parts

| Address | What it does | Built with | Hosted by |
| --- | --- | --- | --- |
| www.cattell.com | The website | Hugo | Cloudflare Pages |
| api.cattell.com | Receives the contact and feedback forms | JavaScript | Cloudflare Worker |
| mta-sts.cattell.com | Tells other email servers to use encryption when they send me email | JavaScript | Cloudflare Worker |
| admin.cattell.com | My private editor for week notes | JavaScript | Cloudflare Worker, behind Cloudflare Access |

Cloudflare also runs the domain name system (DNS) for cattell.com.

## The website

### Hugo

Hugo is a static site generator. It reads Markdown files from the `content` folder, puts them into templates from the `layouts` folder, and writes out plain HTML files.

Plain files mean:

- no database to break into
- no server code to keep up to date
- pages load quickly, because there is nothing to work out when you visit

The build script (`scripts/build.mjs`) downloads the exact Hugo version the site needs, and checks the download against Hugo's published checksum before it runs it. The build uses no npm packages, so a hijacked package can't get into the website.

### Design

- One stylesheet (`assets/css/site.css`), written by hand.
- No web fonts. Pages use the font already on your device.
- Large text and strong contrast, in light and dark mode. You can switch with the button in the header, or let your device choose.
- Works at 400% zoom without sideways scrolling, with just a keyboard, in Windows high contrast mode, and with JavaScript turned off.

### Pictures for social media

When you share a page on social media, a preview picture appears. Hugo draws one for every page while it builds the site, using the page's title and description and the [Inter](https://rsms.me/inter/) font. Nobody has to make them by hand.

### Small extras

- A week notes [feed](/week-notes/feed.xml) for feed readers.
- A [sitemap](/sitemap/) that updates itself.
- Redirects from old addresses, so old links still work.
- A "Copy" button on code blocks.
- Interactive tools, such as [Choose an agile approach](/agile/), that run in your browser.

## Security

### Strict browser rules

Every page is sent with a strict [Content Security Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP). It tells your browser to:

- run only this website's own scripts
- refuse inline scripts and styles
- load nothing from other websites, except Cloudflare's "Are you human?" check and visitor counter

Scripts and styles have a fingerprint in their name and an integrity check, so the browser refuses them if they change.

Markdown can't contain HTML. If a page needs something special, such as a YouTube video, I use a Hugo shortcode instead.

The security headers are in `static/_headers`.

### The forms

The [contact](/contact/) and [feedback](/feedback/) forms send your answers to api.cattell.com. That Worker:

- checks you are human with [Cloudflare Turnstile](https://www.cloudflare.com/application-services/products/turnstile/)
- has a hidden trap field for spam robots
- limits how many forms one visitor can send each minute
- emails the answers to me through [Resend](https://resend.com/), and stores nothing

Contact form messages are encrypted in your browser before they are sent, using my [public PGP key](/pgp/) and [OpenPGP.js](https://openpgpjs.org/). Only I can read them. The Worker refuses any contact message that is not encrypted.

### The editor

My week notes editor at admin.cattell.com is behind 2 locks:

1. [Cloudflare Access](https://www.cloudflare.com/zero-trust/products/access/) lets only me sign in.
2. The Worker checks Access's signed sign-in again on every request, in case a setting is ever wrong.

When I save a note, the editor writes it to GitHub as a [GitHub App](https://docs.github.com/en/apps) with permission for this one repository. That starts the tests and publishes the note.

### Email

The domain has a [DMARC](https://dmarc.org/) policy, which helps stop people sending fake email from cattell.com. It also has an [MTA-STS](https://www.rfc-editor.org/rfc/rfc8461) policy, which asks other email servers to use encryption when they send me email.

### Security policy

There is a [security policy](/security-policy/) and a [security.txt](/.well-known/security.txt) file, so people know how to tell me about a problem.

## Tests

Every change runs through tests on [GitHub Actions](https://github.com/features/actions) before it can go live. They check that:

- every page has a language, a title, one main heading, a skip link and landmarks
- headings don't skip levels, and every image and link has text
- form fields have labels
- there are no inline scripts or styles, and nothing loads from other websites
- every page is under the page weight budget: less than 100 KB of code and text, and no picture over 500 KB
- the Workers behave as they should, including the sign-in checks
- contact messages really are encrypted, and can't be read without my private key

A separate test opens every page in a real browser and checks it with [axe](https://github.com/dequelabs/axe-core) against WCAG 2.2 AA, in both light and dark mode.

Every Monday, [lychee](https://lychee.cli.rs/) checks every link on the website and tells me about broken ones.

[Dependabot](https://docs.github.com/en/code-security/dependabot) tells me when a tool the tests use has a new version. GitHub Actions are pinned to an exact version, so they can't change without me knowing.

Every commit must be signed, and nobody can force-push to the main branch.

## How a change goes live

1. A change is made on a new branch, either by me or by Claude Code.
2. A pull request is opened on GitHub.
3. The tests run.
4. If they pass, the change is merged into the main branch.
5. Cloudflare Pages builds the website with Hugo and publishes it.

## How I built it

### Where it started

Before November 2026, this website was on Google Sites. I wanted something I controlled, that was faster and more accessible.

### Week 1: moving off Google Sites

On 9 November 2026 I started working with Claude Code. In a few days we:

- moved every page and week note off Google Sites, first into [Eleventy](https://www.11ty.dev/)
- moved hosting from SiteGround to Cloudflare Pages
- moved the domain's DNS to Cloudflare
- replaced Google Forms with forms on the website
- added dark mode, a link checker and accessibility fixes

I also tried lots of ideas, such as a chat page, a social media archive and an archive of my Claude sessions. Trying things quickly helped me find out what I actually wanted.

### Week 2: rebuilding it properly

On 18 November 2026 we rebuilt the website from the ground up with Hugo. The main change was splitting it into separate parts: plain files for the website, and small Workers on their own addresses for anything that runs code.

We added the page weight budget, and licensed the code under the [MIT License](https://github.com/jacattell/cattell.com/blob/main/LICENSE) and the words under [Creative Commons BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

### Weeks 3 and 4: tidying and tightening

I asked ChatGPT and Gemini to do security reviews of the code, and fixed what they found. I removed the experiments I no longer used, such as the social media archive and the sessions archive, so there was less to look after and less to go wrong.

I added the [agile approach tool](/agile/), a security policy, my PGP key, and encryption for the contact form.

### Working with Claude Code

Claude Code wrote most of the code. I decided what the website should do, reviewed the changes, and tested them.

The repository has a [CLAUDE.md](https://github.com/jacattell/cattell.com/blob/main/CLAUDE.md) file with rules for Claude, and an [AGENTS.md](https://github.com/jacattell/cattell.com/blob/main/AGENTS.md) file with the same rules for other AI assistants. For example: work on a branch, run the tests, never weaken a test to make it pass, and keep the security rules.

I used Claude Code both on my laptop and in the cloud. Because the tests run on every change, it doesn't matter where a change was made.

## Find out more

- [The code on GitHub](https://github.com/jacattell/cattell.com)
- [Accessibility statement](/accessibility/)
- [Privacy notice](/privacy/)
- [Security policy](/security-policy/)
