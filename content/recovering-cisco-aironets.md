---
title: "I only wanted to reset 2 wireless access points"
date: "2026-12-13"
summary: "How I used a paperclip, Fedora and a packet capture to get 2 old Cisco Aironets working again. Plus what I missed when I tested them."
---

One of the things I loved this year was the [EMF Camp Swap Shop](https://www.emfcamp.org/about/swap-shop). I found several bits of kit that I recovered and have put back into use. The last to do were a pair of Cisco Access Points.

On Saturday evening I had 2 Cisco Aironet 1142N wireless access points I wanted to reset. By the time I’d finished it was Sunday morning and I still hadn’t switched the Wi-Fi on 🙂

I’d been wondering whether I could use them to extend a mesh network. First I needed to find out what I’d got.

## A paperclip + a serial cable

I plugged a USB to serial console cable into my Framework 13 laptop, started picocom on Fedora and switched on the first Aironet.

Nothing.

Tried the other one. Same again.

With the cable disconnected from the Aironet, I used a paperclip to join the transmit and receive contacts on the plug. I typed `abcdefgh12345678` and got `abcdefgh12345678` back. So the cable could at least talk to itself.

I never did get any output from either console.

## Listening to the access points

I reset the first one, waited for the light to go green and looked for it in the list of devices on the router. Couldn’t find it.

I’d forgotten to plug the Ethernet cable into the router.

Having fixed that particular technical problem, I could ping the Aironet. I still couldn’t get to a web page to configure it.

Helpfully, the Aironet was already telling me what software it was running. I just needed to listen.

I connected the laptop to the data side of the Power over Ethernet (PoE) injector. That kept the Aironet powered up while I used `tcpdump` to listen for a Cisco Discovery Protocol (CDP) announcement.

If you’re doing this on Linux, `ip -br link` lists your network interfaces. Replace `INTERFACE` below with the name of your wired one.

```
sudo timeout 90 tcpdump -i INTERFACE -nn -vv -s 0 -c 1 'ether dst 01:00:0c:cc:cc:cc'
```

The address in that command is the standard CDP multicast address. You can use it before you know the address of the device you’re listening for.

Both Aironets announced `C1140-K9W8-M`. The bit I was interested in was the 8.

- `K9W8` needs a Cisco wireless controller.
- `K9W7` can run on its own.

A factory reset wasn’t going to change an 8 into a 7.

## Transferring 512 bytes at a time

I couldn’t find a supported version of OpenWrt for this model. I did have a copy of Cisco’s standalone firmware, so thought I’d have a go at getting the Aironets working independently.

Cisco documents [how to change an Aironet back to standalone mode using the MODE button and a TFTP server](https://www.cisco.com/en/US/docs/switches/lan/catalyst3850/software/release/3se/consolidated_guide/b_consolidated_3850_3se_cg_chapter_01010100.html). TFTP is the Trivial File Transfer Protocol.

I set up a TFTP server on the laptop. The Aironet asked for the right file. The server started. The light flashed red.

I waited 10 minutes.

Still flashing red.

The firmware was about 9 MB. According to `ip -s link`, the laptop’s Ethernet interface had sent about 116 KB in total. So much for “Trivial”.

I downloaded the whole file from the server to the same laptop. That worked. So why couldn’t the Aironet download it?

My first packet capture only looked for TFTP traffic on UDP port 69. That let me see the initial request. The server then picked a different port for the transfer, so I’d filtered out the very thing I wanted to see.

Once I widened the filter I could see the server sending the same 512 bytes of firmware over and over again. The Aironet was broadcasting its replies. Changing the firewall rule alone didn’t get me past the first block.

I switched to [dnsmasq](https://thekelleys.org.uk/dnsmasq/docs/dnsmasq-man.html) and used `--tftp-single-port`. That kept the server end of the transfer on port 69. I switched off the DNS part of dnsmasq and gave it a folder containing just the firmware. I kept the laptop connected directly to the injector for the transfer.

This time I could watch the number of bytes going up. Eventually dnsmasq said it had sent the file.

I waited for the Aironet to restart and listened again.

`C1140-K9W7-M`

Never been so pleased to see a 7.

## Locking myself out

I logged into the web interface, enabled HTTPS and switched off HTTP. Firefox and the Aironet couldn’t agree on an encryption method.

Oops.

Another reset later I was back in. Thankfully the 7 had survived.

I created a new administrator account, tested it in a private browser window and removed the default account. Getting Secure Shell (SSH) working took a bit longer. Fedora’s OpenSSH client and the Aironet couldn’t agree on a host key algorithm either.

PuTTY’s command line client, Plink, worked. I could leave Fedora’s security settings alone.

This time I kept the existing session open, started a second one and checked I could still log in after each change. I restricted remote administration to SSH version 2, removed older encryption options, limited where I could log in from and switched off web management.

I also switched off CDP. Having just found out how much information it volunteered to anyone listening on the local network, I thought I’d let it have a rest.

## The 37 bytes I nearly missed

I saved the settings, restarted both Aironets and logged back in to each of them. I thought I’d finished testing.

Then I backed up both the startup configuration (what the device should load) and the running configuration (what it’s actually using).

On both devices the running copy was 37 bytes shorter.

I compared the files. The same line was missing on both. A restriction I’d tested before restarting was in the saved configuration and missing from the running one.

I’d checked that I could still get in. I hadn’t repeated the test to check what was being kept out.

Next time I’ll do both after the restart.

These are old, unsupported access points. I’d only use them for experiments on an isolated network. I quite like the idea of getting some of my old computers talking to each other.

For now, the Wi-Fi is still off.
