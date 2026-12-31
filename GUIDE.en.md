# Seasonal Mod · Player guide

**English** · [简体中文](说明文件.md) · [日本語](GUIDE.ja.md) · [Home](README.md)

## Build on Windows

The source build covers **6-1 through 11-5**. Supply your own Windows GOTY installation. Its folder must contain both `main.pak` and `properties\`. Keep the original installation separate from the repository.

Install Git, Windows PowerShell, `curl.exe`, `tar.exe` and Visual Studio 2022 or Build Tools. Select **Desktop development with C++**, including MSVC v143, x86 tools and a Windows SDK. The first build needs internet access to fetch the pinned source and missing dependencies.

Run these commands in PowerShell. Skip the first two lines if you already have the repository open at its root. Replace the sample folder with your GOTY installation path.

```powershell
git clone https://github.com/tearsofgreed/pvz-seasonal-mod.git Seasonal-Mod
cd Seasonal-Mod
$gameDir = 'D:\Games\PvZ-GOTY'
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\current\Build-EasterEggPult.ps1 -Action Build -GameDir $gameDir
```

Wait for `Built:` followed by the path to `EasterEggPult.exe`. If the game data cannot be found, check that the path points to the folder containing the archive itself. After a game patch update, rerun the build command from the same folder with the correct game path.

## Start or continue

- **Campaign** — Double-click [Start-Mod.cmd](Start-Mod.cmd) and select **Adventure**. Dave gives you Bee Orchid before the first seed selection. First-encounter demonstrations include Chinese text.
- **Practice** — Try [6-1](current/Start-6-1.cmd) or [11-5](current/Start-11-5.cmd) directly. Practice uses a separate profile. Return to the root launcher to continue your campaign.
- **Saves** — Back up `current/mod-adventure-data/userdata/` before moving your source build. The separate Chinese packaging configuration covers 1-4 to 5-10 and then 6-1 to 10-5. It stores progress under `%LOCALAPPDATA%\PvZ-Seasonal-Mod-zh-CN\mod-adventure-data\`. Use the source build for Chapter 11.

## Optional playtesting

The packaged launcher asks before saving play records. Decline to play without recording. Under **Play records** you can change your choice, see session counts, time and results by level, or export a ZIP. Turning recording off keeps earlier sessions. The ZIP contains your random ID and gameplay logs, including controls, board states and timing. Nothing is uploaded. You choose whether to send the file to the team. Both languages share the same choice and ID under one Windows account.

Source builds record locally by default. [Open local records](Open-PlayRecords.cmd) or set `PVZ_PLAY_RECORD=0` before starting the game to turn recording off.

## The six chapters

| Chapter | What to watch for |
| --- | --- |
| 6 · Lunar New Year | After the first flag, glowing bands warn you ten seconds before fireworks hit two lanes. Protect key plants with Umbrella Leaf. Defeat the three-headed dragon to unlock Moss. |
| 7 · Christmas | Thaw frozen tiles with Moss and plant on them before they freeze again. Snow Fir stops jumping reindeer. Save 1,000 sun to upgrade one into a Christmas Tree. [Santa’s sleigh](current/Start-7-5.cmd) arrives in the final wave. |
| 8 · Day of the Dead | Follow the notes from the trumpet to the graves. At 1.76 seconds into each call, one dancer rises from each remaining grave. Cover empty ground before flag waves. Load a [Dream Lantern](current/Start-DreamLantern-Test.cmd) with a Cherry Bomb and click to burst the bubble. Clear 8-4 to unlock Festival Marigold before facing Catrina. |
| 9 · Easter | Sun showers change your income. Reserve sun for manual attacks. The Rabbit Lord burrows underground in [9-5](current/Start-9-5.cmd). Aim again when he surfaces. |
| 10 · Halloween | Light the pool with ghost fire to see through the fog. The Count appears in wave 10 of [10-5](current/Start-10-5.cmd). Finish the remaining waves to unlock Cotton. |
| 11 · High winds | In [11-3](current/Start-11-3.cmd), lure the two sail carriers into one lane with Titan Arum to make them fold the sail. In 11-5, the siege engine advances in a leftward wind and launches enemies in a rightward wind. As its health drops, it switches from Imps to regular Zombies and then Coneheads. Watch the landing markers. |

Each new attempt in Chapter 11 rolls a fresh starting wind and timing. The wind reverses every 10–18 seconds of game time. Use Blover during a leftward wind to turn the rest of it into a tailwind and keep the full rightward stretch that follows. Blover cannot extend an existing tailwind. Triplaris blows right for six seconds while the weather clock keeps running.

## Plants and the Almanac

Select **Mod Plants** or **Mod Zombies** at the bottom of the Almanac. Click a preview to see it at battle scale. The book lists 38 plants and 21 zombie entries, including plants available only in trials. Seed selection follows your actual unlocks. Green cards are planted directly. Purple cards need a base plant.

- **[Bee Orchid](current/Start-BeeOrchid-Test.cmd)** costs 150 sun. Click the plant, then aim near a zombie. After a kill it looks for another target in the surrounding nine tiles. You can redirect it at any time.
- **[Trellis](current/Start-Trellis-Fruit-Test.cmd)** unlocks after 7-1. Use the upper half to place a compatible plant above another. After 7-3, the shop offers the thorn upgrade for 10,000 coins.
- **[Festival Marigold](current/Start-FestivalMarigold-Test.cmd)** costs 125 sun. Collect seven distinct notes to launch piercing attacks. On an upper tier, the notes can also chase airborne enemies.

## Pea Trip

Choose the green **TRIP** key below the Almanac or launch [Pea Trip](current/Start-Pea-Trip.cmd). This mode has its own card pool and leaves Adventure unlocks unchanged.

Start with 1,250 sun. Preview a route, choose the upper or lower branch with the arrow keys and press Enter. Pick eight seeds at each stage. Scroll down for mod plants. Sun is collected automatically and cards recharge in half the usual time.

Each flag lasts eight waves. The first four stages have two flags each, then three per stage. Choose blessings as you progress. After stages two and four, visit Dave’s shop from the map before committing to the next route. Purchases and planting draw on the same sun supply.

[Detailed blessing tables in Chinese](说明文件.md#豌豆远征) · [Trial launcher list](说明文件.md#试玩入口) · [Build, editor and packaging notes in Chinese](DEVELOPMENT.md)
