---
title: "My public PGP key"
date: "2026-12-07"
description: "My public PGP key, where to get it, and how to use it to send me encrypted messages."
lede: "Use my public key to send me messages that only I can read, and to check that files I sign really come from me."
---

PGP stands for [Pretty Good Privacy](https://www.openpgp.org/about/). It is a way to encrypt and sign messages.

## About the key

- Name: James Cattell
- Email: [james@cattell.com](mailto:james@cattell.com)
- Fingerprint: `CF98 255A 3386 4726 AC95 781B ED21 1077 9F2B BB4A`
- Type: Ed25519 for signing, Curve25519 for encrypting
- Made: 7 December 2026
- Expires: never

The fingerprint is how you know you have the right key. Always check it before you use the key.

## Where to get it

You can get the key from any of these places. They are all the same key.

{{< pgp-key "link" >}}

- [keys.openpgp.org](https://keys.openpgp.org/vks/v1/by-fingerprint/CF98255A33864726AC95781BED2110779F2BBB4A), a public key server.
- Copy it from [the key as text](#the-key-as-text) at the bottom of this page.

## How to use it

### The easy way: the contact form

The [contact form](/contact/) encrypts your message with this key for you. You do not need to install anything.

### Encrypt an email with GnuPG

These steps use GnuPG (`gpg`), which works on Linux, Mac and Windows.

1. Add my key to GnuPG. Use the file you downloaded:

   ```
   gpg --import james-cattell.asc
   ```

   Or get it from the key server:

   ```
   gpg --keyserver hkps://keys.openpgp.org --recv-keys CF98255A33864726AC95781BED2110779F2BBB4A
   ```

2. Check the fingerprint matches the one shown above on this page:

   ```
   gpg --fingerprint james@cattell.com
   ```

3. Write your message in a file, for example `message.txt`, then encrypt it:

   ```
   gpg --armor --encrypt --recipient james@cattell.com message.txt
   ```

4. This makes a file called `message.txt.asc`. Paste its text into an email, or attach the file, and send it to [james@cattell.com](mailto:james@cattell.com).

### Encrypt an email in your email program

Some email programs can encrypt for you. Thunderbird has this built in: import the key file in its OpenPGP Key Manager, then turn on encryption when you write to me.

### Check a signed email from me

I sign some of my emails with OpenPGP. If you receive a signed email from me, you can use my public key to check the signature.

### Check a file I have signed

If I send you a file with a signature file (ending `.sig` or `.asc`), run this to check it came from me:

```
gpg --verify file.sig file
```

GnuPG should say "Good signature from James Cattell" and show the fingerprint on this page.

## The key as text

{{< pgp-key >}}
