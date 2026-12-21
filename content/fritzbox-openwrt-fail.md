---
title: "I got OpenWrt working on 3 FRITZ!Boxes. Then I took it off again"
date: "2026-12-21"
summary: "How I got 29 Mbps in the annex, no internet in the kitchen and 3 copies of FRITZ!OS back on the routers using Fedora."
---

Went into the kitchen to see how fast the internet was on my mobile.

Connected to the Wi-Fi. Couldn’t get a web page to load.

Switched on the hotspot on my mobile so I could use my laptop to tell ChatGPT the Wi-Fi in the kitchen wasn’t working.

I’d just spent quite a lot of time measuring how well it was working 🙂

## Having a play with OpenWrt

When I [had a play with 2 old Cisco Aironets](/recovering-cisco-aironets/) I wondered about using them to extend a mesh network. I’ve also got 3 FRITZ!Box 7530s that will run [OpenWrt](https://openwrt.org/).

So I thought I’d have a go at doing the whole thing.

My broadband provider, Zen Internet, supplied a FRITZ!Box 7530 AX. I left that connected to the internet while I set up a second network with a Turris Omnia.

The plan was to connect the study to the Omnia with an Ethernet cable. The kitchen and the annex would connect over Wi-Fi. I wanted to be able to wander round the house with my mobile and have it move from one wireless access point to another.

I started with the annex. Got the 2 routers talking to each other, connected my mobile and ran a speed test. Moved between the 2 access points and checked which one my mobile was connected to.

All worked.

Moved the annex router to the annex.

## I could see it

I could stand by the Omnia and see the router in the annex. There’s about 12 metres between them and a double glazed window at each end.

The 2 routers could see each other too. Each told me the other one was connected, authenticated and authorised.

I sent 20 pings. Got 0 replies.

Moved the router and tried again. Sent 60 and got 60 back.

By Monday morning I’d installed OpenWrt on the other 2 FRITZ!Boxes, backed everything up and replaced the 7530 AX with a DrayTek Vigor 130 modem and the Omnia. This involved moving the Omnia.

Lost the annex again.

## How fast is the kitchen?

I took the laptop over to the annex, plugged it into the router and used my mobile to get on the internet.

The laptop could pick up the Wi-Fi from the kitchen. Eventually I got the annex talking to the kitchen on 2.4 GHz and the kitchen talking to the Omnia on 5 GHz.

I used iperf3 to send data from one router to another. This meant I could test each bit of the journey separately without involving Zen.

Sending data from the Omnia to the kitchen I got 9.51 Mbps. Sending it back I got 29 Mbps. Same 2 routers. Same bit of house.

I moved the Omnia a little. The signal improved. Still couldn’t ping it from the kitchen. Restarted the 5 GHz radio on the kitchen router and tried again. 30.4 Mbps.

Then I moved the kitchen router. Here’s what happened to the download speed all the way from the Omnia to the annex.

- Before I moved either of them, 9.16 Mbps.
- After moving the Omnia, 18.8 Mbps.
- After moving the kitchen router, 29 Mbps.

I was getting about 32 Mbps from Zen.

I sent 600 pings from the annex to the Omnia and got this back.

```
600 packets transmitted, 595 packets received, 0% packet loss
```

I make that 5.

It occurred to me that we rarely have anyone staying in the annex. Perhaps I ought to go and try the internet in the kitchen.

## Back to the kitchen

Restarted the 5 GHz radio again. The internet came back.

I wondered if I could use the wired connection to the study to get round the problem. Set up a separate test connection between the study and the kitchen on 2.4 GHz. Got 29 Mbps one way and 42.1 Mbps the other.

ChatGPT and I had got to step 282. A 30 minute ping test.

After 807 pings I typed this into ChatGPT.

> I’m bored with this. I want to revert all of the FRITZ boxes back to FRITZ OS

## I don’t have Windows

I plugged the 7530 AX back in. That got me back on the internet.

The [FRITZ!Box recovery program](https://fritz.com/en-uk/pages/recover) is a Windows executable. My Framework 13 runs Fedora.

Helpfully [someone else had got it working using Wine](https://github.com/freifunk-gluon/gluon/issues/3023).

I had another small problem. The router I was about to restore and the one I was using to get on the internet both had the same IP address.

I had 2 Ethernet adapters for the laptop. I put one of them in a separate Linux network namespace and ran the recovery program in there using Wine. As far as the recovery program was concerned there was only one router. I could carry on using the other one.

It found the FRITZ!Box, told me it had settings specific to Zen Internet and refused to do anything else.

Even more helpfully [someone had written up exactly this problem with a Zen FRITZ!Box 7530](https://github.com/bretmac/avm-fritzboz-7530-openwrt).

I removed the provider setting from the bootloader and ran the recovery program again. This time it worked. Repeated the exercise twice more and had all 3 back on FRITZ!OS.

I never did find out why the kitchen kept losing its connection to the Omnia.

I’ve connected the first FRITZ!Box to the 7530 AX with the Ethernet cable to my study. It appeared in the list of devices in the mesh.

Called Kitchen.
