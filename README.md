<p align="center">
  <img src="docs/banner.jpg" alt="PadPort — Play your RPG Maker games on Android.">
</p>

<h1 align="center">PadPort</h1>

<p align="center">
  <b>Play your RPG Maker games on Android, with a controller.</b><br>
  Copy the game folder from your PC, add it in PadPort and press Play. No converting, no PC needed,
  and your game files are never changed. On dual-screen handhelds such as the AYN Thor, the second
  screen can show a panel made for the game you're playing.
</p>

<p align="center">
  <a href="https://github.com/mkaflowski/PadPort/releases"><img src="https://img.shields.io/github/downloads/mkaflowski/PadPort/total?label=downloads&color=d16197" alt="Downloads"></a>
  <a href="https://github.com/mkaflowski/PadPort/releases/latest"><img src="https://img.shields.io/github/v/release/mkaflowski/PadPort?include_prereleases&label=release&color=8e5cd9" alt="Latest release"></a>
  <img src="https://img.shields.io/badge/Android-8.0%2B%20·%20arm64-4CC38A" alt="Android 8.0+, arm64">
  <img src="https://img.shields.io/badge/RPG%20Maker-MV%20·%20MZ%20·%20XP%20·%20VX%20·%20VX%20Ace-e2557d" alt="RPG Maker MV, MZ, XP, VX, VX Ace">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0--or--later-lightgrey" alt="License GPL-3.0-or-later"></a>
</p>

<p align="center">
  <a href="https://apps.obtainium.imranr.dev/redirect?r=obtainium://add/https://github.com/mkaflowski/PadPort"><img src="https://raw.githubusercontent.com/ImranR98/Obtainium/main/assets/graphics/badge_obtainium.png" width="200" alt="Get it on Obtainium"></a>
</p>

> **No games are included.** PadPort is only the player. Use your own copy of the game.

## Features

- **RPG Maker MV and MZ** games straight from their original PC folder.
- **RPG Maker XP, VX and VX Ace** too (experimental).
- **Controllers**: Bluetooth, USB and the built-in controls of handhelds like the AYN Thor, with
  **button mapping**, a **controller tester** and a **keyboard mode** for games that only listen to
  the keyboard. Optional **on-screen controller** for touch screens.
- **Game library** with artwork from the game itself, from Steam, or your own picture.
- **Save backups**: export your saves and import them again.
- **Two screens**: panels made for specific games on the second screen (experimental, see below).
- **Two browser engines** for MV / MZ: GeckoView, the 64-bit Firefox engine built into PadPort
  (default), and the Android System WebView. See [Why GeckoView?](#why-geckoview)
- **Fixes for PC-only add-ons** in known games, see [Games with extra fixes](#games-with-extra-fixes).
- English and Polish, following your Android language.

## Two screens

When one of these games starts on a device with a second screen, its panel opens there. The game
stays on the main screen; battle commands and the game's own menus stay there too.

| Game | RPG Maker | On the second screen |
|---|---|---|
| **Look Outside** | MZ | Your party with portraits, HP, stamina, status and gear, plus an inventory button: pick an item on the bottom screen and use it. |
| **To the Moon** | XP | A notebook with Characters, Notes and Items. Tap an entry to read it. Only shows what you already have in your game. |
| **Fear & Hunger** | MV | Your party with portraits, Body and Mind, lost limbs, conditions such as hunger, fear or bleeding, and equipment. In battle, a card shakes when that character loses Body. |
| **Welcome to Elderfield** | MZ | Your character (portrait from the character creator, HP/MP, energy, effects, gear), the time, weather and gold, under a sky that follows the time of day, season and weather. Use items from the bottom screen; the game's own prompts appear as buttons. |
| **Demons Roots** | MV | **Dialogue**: the story so far as a chat, with the speakers' portraits and the current line highlighted, so you can scroll back through anything you skipped. **Party**: portraits, level, HP/MP, states and gear, the reserve and the other parties. Switches to the party during battles by itself. |

<p align="center">
  <img src="docs/look-outside-thor.jpg" width="70%" alt="Look Outside on the AYN Thor: a battle on the top screen, party status and the Items button on the bottom screen">
</p>

When you add one of these games, PadPort asks if you want the second screen. Turn it on or off any
time in the game's ⋮ menu or in the menu while playing.

> **Experimental.** The two-screen mode is new. It may be unstable and can make the game crash.
> Save often; if you run into problems, turn it off in the game's ⋮ menu and
> [open an issue](../../issues/new).

Want a panel for another game? [Open an issue](#want-a-game-supported-or-a-two-screen-panel-for-it).

## Install

1. Download the APK from [Releases](../../releases), or add `https://github.com/mkaflowski/PadPort`
   to [Obtainium](https://github.com/ImranR98/Obtainium) (the badge above does it in one tap) to get
   updates automatically. Android asks you to allow installing apps from this source; allow it.
2. Copy the **whole game folder** from your PC to the device, for example to
   `Download/Games/Look Outside`. If the game is in a ZIP, unpack it first.
3. Open PadPort, tap **Add game folder** and pick the game folder (the one with `index.html`, or the
   one that contains `www`). Allow access when asked.
4. Tap **Play**.

**Needs** Android 8.0 or newer on a 64-bit ARM device (almost every phone and handheld from the
last few years).

Folders copied from a PC often carry the Windows runtime (NW.js, Chromium, Steam libraries), which
can be hundreds of MB. When you add an MV / MZ game, PadPort lists those files with their size and
offers to delete them. It never touches game data or saves, and asks before deleting anything.

When the game gets an update on PC, copy the new files over and use **Refresh files after a game
update** in the game's ⋮ menu.

## Controls

Default buttons in most RPG Maker games (games can change them):

| Button | What it does |
|---|---|
| A / cross | confirm, talk |
| B / circle | cancel, back |
| Y / triangle | game menu |
| L1 / R1 | previous / next page |
| D-pad or left stick | move |

If a button does nothing:

- Open **Controllers · mapping and test** and press it. The tester shows what the game receives.
- If your controller acts like a keyboard, use **Map** to teach PadPort its buttons.
- On the AYN Thor and similar handhelds, use the device's standard gamepad mode. The system's
  touch-mapping tools can catch buttons before they reach the app.
- Some games only react to the keyboard: switch the control mode to **Keyboard** and the controller
  presses keys instead (you choose which key each button presses).

The **on-screen controller** is in the controller settings and in the menu while playing, with a
transparency slider.

## While playing

- The game fills the screen and keeps its shape (black bars at the sides on wider screens).
- The small menu button hides after 5 seconds. Touch the screen or press Back to bring it back.
- From that menu: **Export saved games**, **Import save backup**, on-screen controller, second
  screen on/off, diagnostic log, **Back to library**.
- **Limit the screen to 60 Hz** (off by default, MV / MZ): RPG Maker games run at 60 FPS, so on
  90 / 120 Hz screens (e.g. AYN Thor) this saves battery. A game's "unlimited" FPS then means 60.

## Saves

Save the normal way inside the game. Saves are kept inside PadPort, separately for each game.

**Uninstalling PadPort or clearing its data deletes your saves.** Export them first with **Export
saved games** in the menu while playing. Exporting copies what the game has already saved; it does
not make a new save of where you are right now.

## Why GeckoView?

MV and MZ games are web games, so PadPort needs a browser engine to run them:

- **GeckoView** (default): the Firefox engine. PadPort carries its own copy, and it always runs as
  **64-bit**, so big games have plenty of room.
- **Android System WebView**: the browser engine built into Android.

On some devices, like the AYN Thor, the System WebView is old and runs games as a **32-bit**
process. That can use only about 3–4 GB of memory, and big games such as *Look Outside* can crash
there ("The game stopped"). On the Thor it can't even be updated from Google Play.

To switch a game to the System WebView, untick **Use GeckoView (64-bit engine)** in the game's
⋮ menu. The setting is kept per game.

**Each engine has its own saves.** After switching, the game doesn't see the saves made with the
other engine. They are not deleted: switch back and they are there. To move saves, **Export saved
games** in one engine and **Import save backup** in the other.

## Games with extra fixes

Some games use PC-only add-ons. PadPort carries small fixes for those it knows:

| Game | RPG Maker | What PadPort fixes |
|---|---|---|
| **Welcome to Elderfield** | MZ | Starts at all (its Steam and plugin-toggle add-ons stop it outside the PC version). NPC gift reactions work. The in-game radio, including *The Weather Channel*, plays. |
| **Demons Roots** and other games using **Saba_SimpleScenario** | MV | Story scenes play. The plugin reads PC-only data while loading and failed outside the PC version, so every scene that uses it was skipped. |
| Games using the **FOSSIL** plugin | MZ | FOSSIL rewrites its start page on PC; PadPort serves that page directly. |
| Games that ask for **full screen** at start | MV / MZ | The request is answered as done (PadPort is already full screen) instead of stopping the game. |

## If something goes wrong

- **The game doesn't start or shows an error:** open the menu while playing, choose **Diagnostics /
  copy log**, and send the log with your question.
- **The game closes by itself** ("The game stopped" or "Android closed the game to free memory"):
  your saved progress is kept. For MV / MZ games, try the other engine (see
  [Why GeckoView?](#why-geckoview); saves are separate per engine).
- **The game worked before an update:** use **Refresh files after a game update** in the game's
  ⋮ menu.
- **XP / VX / VX Ace** are experimental. Games that need the RPG Maker RTP installed may miss
  graphics or sounds. MIDI music and videos don't play.
- Some MV / MZ games use PC-only add-ons and may need extra support. Tell us which game it is.

## Want a game supported, or a two-screen panel for it?

**[Open an issue](../../issues/new)** with:

- the game's name (and a Steam or itch.io link if there is one),
- which RPG Maker it uses (MV, MZ, XP, VX or VX Ace), if you know,
- your device and Android version,
- what happens: it doesn't start, crashes at a certain place, a button doesn't work...
- the log from **Diagnostics / copy log**, if the game starts at all.

For a **second-screen panel**, write what you'd like to see there (party, map, inventory, notes...).

## For developers

- [DEVELOPMENT.md](DEVELOPMENT.md): how it works, building, tests, why GeckoView (Polish)
- [RGSS.md](RGSS.md): RPG Maker XP / VX / VX Ace support (Polish)
- [DUAL_SCREEN.md](DUAL_SCREEN.md): adding second-screen panels (Polish)

## License

PadPort is licensed under **GPL-3.0-or-later**, see [LICENSE](LICENSE). Third-party components keep
their own copyright notices and licences.

The XP / VX / VX Ace support uses the **mkxp-z** engine, which is GPL, so the APK is distributed
under GPL-3.0-or-later together with its source code. Details:
[`app/src/main/assets/rgss/NOTICE.txt`](app/src/main/assets/rgss/NOTICE.txt).

PadPort does not include any games. Play only games you own.
