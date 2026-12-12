---
title: "How I test this website"
date: "2026-12-12"
url: "/tech-stack/tests/"
crumb:
  text: "How this website is built"
  url: "/tech-stack/"
description: "What GitHub Actions checks before I publish a page, how I test accessibility and page size, and when I check for broken links and software updates."
lede: "When I add a week note, I want to know that you can find it on the home page, read it on a phone and get to the previous week's note. So I test the whole website, even when I only change one page."
---

## When the tests run

When I open or update a pull request on GitHub, 2 jobs run in parallel. One builds the website and tests the pages and code. The other opens the pages in a browser.

I check the results before merging the change. Both jobs run again when the change reaches the main branch. Cloudflare Pages builds and publishes the website from that branch.

You can [see the latest test results on GitHub](https://github.com/jacattell/cattell.com/actions/workflows/test.yml).

## How I test the website locally

I can run the first job on my computer with `npm test`. Hugo builds a fresh copy of the website. If it needs downloading, the build script checks the file against Hugo's published checksum. Even a warning from Hugo stops the build.

The tests then read the files Hugo made and try out the code that runs the forms, the editor and the interactive tools.

### Readers can find and read each page

- The main pages exist. Each page has a language, a unique title, navigation, one main heading and a link to skip to the main content.
- Headings follow each other in order. For example, a level 2 heading can lead to a level 3 heading, but can't jump straight to level 4.
- Pictures have a text alternative or are marked as decorative. Links have text and warn you if they open a new tab. Form fields have labels.
- Every page links to the [accessibility statement](/accessibility/), [privacy notice](/privacy/) and [sitemap](/sitemap/).
- The sitemap you can read matches the one for search engines. Thank you pages stay out of search results and the sitemap. Public pages have a picture for sharing on social media.
- Old addresses still take you to the right place. There are also checks that pages I've removed, including the social media archive and Ask my AI, haven't reappeared.

### Week notes appear in the right order

A week note has 2 dates. For example, [week 50 of 2026](/week-notes/2026/50/) started on Monday 7 December. I published it on Saturday 12 December.

The tests check that the note keeps its Monday date, while Latest updates uses the publication date. The first 6 entries in [All updates](/updates/) must match the home page. The full list includes every dated page.

Other tests check week note titles, dates, the order of the notes, the links to older and newer notes and the [week notes feed](/week-notes/feed.xml).

### Each page stays within 4 download limits

I set 4 limits. A page has to meet all 4.

| What the test measures | Maximum size |
| --- | --- |
| Compressed HTML, stylesheets and JavaScript together | 100 KB |
| All pictures that load straight away | 500 KB |
| Any one picture | 500 KB |
| The whole page, including pictures that load as you scroll | 2 MB |

For example, 2 pictures of 300 KB each are small enough on their own. If both load straight away, the page fails. A separate check uses an older week note to make sure pictures can wait until you scroll towards them.

### Pages only run permitted code

The tests check the rules I send to your browser, including the Content Security Policy. They look for scripts or styles written directly into pages and files loaded from other websites. They also check that Markdown can't add raw HTML and that videos are links.

Other checks cover the build itself. It needs no npm packages to build the website. Cloudflare Pages must use the right output folder and have no access to private data. The [security contact file](/.well-known/security.txt) must be in date and point to my [security policy](/security-policy/).

### Forms check submissions and protect contact messages

The tests use sample messages and stand-ins for external services. Here’s what they check.

- The [contact](/contact/) and [feedback](/feedback/) forms send answers to the right address, include a spam trap and use options the receiving code understands.
- The forms check where a request came from, require the human check, reject invalid or oversized submissions and limit repeated requests.
- A valid submission produces an email request and sends you back to the website.
- The contact form uses the expected version of OpenPGP.js and [my public key](/pgp/), with the right fingerprint and a working download.

One test encrypts messages containing accents, emoji and line breaks, as well as long messages. It checks that the original text isn't visible and that the receiving code accepts the encrypted message.

A separate test checks that the email encryption policy (MTA-STS) is served on the right address and covers the Google mail servers I use.

### Only I can edit my week notes

The tests check the signature, issuer, intended recipient, expiry time and email address on a sign-in. They check that every part of the editor needs a valid sign-in, changes come from the editor itself and private replies aren't cached.

They also check that the editor can sign in to GitHub, list, open and save notes in the right format and show a preview without letting unsafe links or HTML through.

### The interactive tools give the expected results

- [Choose an agile approach](/agile/) gets different combinations of answers, including several answers to one question and no answers at all. The tests check the scoring, recommendations, extra advice, question flow chart and which pages appear in search results.
- The [senior delivery manager knowledge test](/senior-delivery-manager-test/) must have 33 questions across 11 skills. The tests check the answer choices, scores, study order and links back to the curriculum. If you give no answers, you shouldn't get a study plan.

## Browser tests check accessibility

The second job uses Playwright to open every page in Chromium, once in light mode and once in dark mode. It runs axe to check the parts of the Web Content Accessibility Guidelines (WCAG) up to version 2.2, levels A and AA, that it can test automatically. It also checks accessibility best practices.

On the home page, the test presses Tab. The first thing it should reach is the skip link. It presses Enter and checks that the keyboard focus moves to the main content.

It also checks for sideways scrolling at 320 pixels wide, the equivalent of zooming in to 400% on a 1,280 pixel wide screen. It tries this on the home page, the delivery page, a week note, the unconference basics page and the contact form.

A test can tell me that a picture has a description. I still need to read it to know whether it's useful.

## Some checks run on a schedule

### Broken links every Monday

A link can break long after I publish a page. At 06:17 UTC every Monday, [Check links](https://github.com/jacattell/cattell.com/actions/workflows/links.yml) is scheduled to build the website and run lychee over the HTML files. It checks links within the website and links to other websites.

It allows 30 seconds for a reply and up to 2 retries. A “too many requests” reply doesn't count as a broken link. Some websites, including LinkedIn, block automated checks. I have to check [the exceptions](https://github.com/jacattell/cattell.com/blob/main/lychee.toml) by hand.

If a link fails, the report lists it. I can also start the check myself. It runs when I change the link checker settings or workflow too.

### Software updates every week and month

[Dependabot](https://github.com/jacattell/cattell.com/blob/main/.github/dependabot.yml) checks OpenPGP.js every week. Every month it checks the GitHub Actions I use and the packages for the browser tests.

When it finds an update, it can open a pull request. That starts the same tests as a change I make myself.

## Find out more

- [How this website is built](/tech-stack/)
- [Read the tests on GitHub](https://github.com/jacattell/cattell.com/tree/main/test)
