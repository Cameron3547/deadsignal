# dead signal — the lost territories

A standalone 3D third-person survival shooter with three modes across a 1.35 km × 1.35 km procedural quarantine world: The Lost Territories sandbox, the six-chapter The Last Transmission campaign, and the original Survival Operation.

## play

Open `index.html` in a WebGL-capable desktop browser or use GitHub Pages. No build step or external libraries. Keep `sandbox.js` and the bundled `gunshots.js` beside `index.html`; the game has a synthesized fallback.

## sandbox mode — the lost territories

Choose **New Sandbox** to start at the relay safehouse. **Continue Sandbox** restores the last saved expedition. The mode saves every 20 seconds during play, on exit and when you choose **Save Expedition** from the field pack. On death you can retry from the latest save.

- **I** opens the field pack. Scavenge marked crates, eat, drink, craft bandages and use cleaning kits on the equipped firearm. Bites raise infection, heavy hits can cause bleeding and worn firearms can jam.
- **E** opens workbenches and interacts with survivors, supplies and vehicles. Claim a safehouse to use its lockers, rest and place a barricade in front of you. Antibiotics can be mixed at the workbench.
- **C** toggles crouch. Approach unaware infected from behind and press **X** for a silent takedown. **F** toggles the battery-powered flashlight. Rest at your safehouse to recharge it.
- **M** shows safehouses, factions, distress signals, radio supply drops and utility trucks. Trade with the Free Settlers or the Cordon to gain reputation and unlock better prices. Bring a bandage or two cloth to the distress beacon to recruit Jules.
- Press **E** near a truck to drive, **WASD** to control it and **E** to get out. Use the pack near a truck to refuel or repair it. Engines attract infected.
- Time and weather change as you explore. Roaming groups and gunfire-driven hordes can overlap. Exploring safehouses and other landmarks, scavenging, crafting and completing encounters grant experience. Survival ranks increase pack capacity.

## story mode — the last transmission

Choose **New Story** at the title screen. Existing campaigns require confirmation before replacement. Follow the objective marker and press E near named characters or mission items; dialogue pauses gameplay and choices have consequences.

- Six chapters: The Last Voice, Do No Harm, The Price of Safety, Blackridge, The Last Transmission, The Last Flight.
- Rescue a medic and escort her to a refuge, or abandon her and recover supplies. If she dies, the campaign continues with that consequence.
- Decide whether to ally with the Cordon or prioritize civilians. The alliance costs medicine but gives supplies and reduces the final relay defence duration and enemy pressure.
- Secure the archives, retrieve evidence, and choose between a public transmission and a military extraction code.
- Defend the relay while within 28 metres, then reach Eagle extraction. Choices unlock different final decisions and four narrative outcomes.
- Checkpoints save locally after objectives and decisions, including equipment, inventory, campaign flags and journal. **Continue Story** restores the last checkpoint, not the precise moment you quit. On death, use **Retry Checkpoint**. A completed campaign clears its active checkpoint.
- Choose **Survival Operation** to play the original three-power-cell mission independently of the campaign.

## loadouts and operative

Choose from eight weapons across primary, sidearm and support slots. Primary optics, extended magazines and muzzle attachments change weapon characteristics. Customize jacket, trousers, skin tone, headgear and armour. Light armour improves mobility; heavy armour trades movement for protection. Choices are saved locally in your browser.

## ambient soundtrack

The original procedural soundtrack plays in both story and survival modes. Soft minor-key drones and sparse synth notes accompany exploration, a low rhythmic pulse builds during nearby combat and relay defence, and music becomes quieter during Field Link dialogue and pause screens. Music is generated with Web Audio, not external recordings. Browser audio starts after the first click or key press. Main-menu and pause-menu music volume and on/off controls persist locally; the main-menu SFX switch is independent. The music fades out when the browser tab is hidden.

## melee and noise

Choose a field knife, baseball bat or fire axe in the loadout screen, select it with 4 and swing with the left mouse button. Melee uses stamina, requires range and a clear attack arc, and can stagger enemies. The knife is fast, the bat can hit multiple targets, and the axe is powerful but slow. Melee alerts infected only at close range without increasing the gunfire threat meter.

Gunshots alert infected at different distances according to weapon type. Repeated shots and grenade blasts raise the noise meter and sustain a regional horde director. It sends repeated groups while the noise pressure remains high, replacing defeated infected up to the active enemy cap (48 recruit, 64 survivor, 80 nightmare). Quiet eventually reduces the pressure; moving far enough away from the noise source also ends that local event. Thin fence edges now block navigation links, helping enemies find routes around them. Suppressed firearms still make noise, but have a much smaller detection radius and slower threat buildup. The meter gradually decays when quiet. Raider gunfire can also attract nearby infected. Gunshots now use six locally bundled real recorded sound effects from The Free Firearm Sound Library (CC0), with weapon-specific playback variation, distance filtering and suppression effects. The earlier synthesized sounds remain as an offline fallback if the sample asset is unavailable.

## active reload

Press R to start a reload. Press R again when the white marker is in the gold zone for a perfect reload or pale green zone for a good reload. A mistimed second press adds a delay; skipping the second press completes a normal reload. Weapon switching cancels reloads.

## controls

- WASD: move; mouse: look
- Left click: fire; right click: aim
- Shift: sprint; Space: jump / vault; Ctrl: dodge
- R: reload / active reload timing
- E: interact; Q: heal; G: grenade
- 1–4: weapons (4: melee)
- M: world map (pauses play); Esc: pause/release mouse

## traversal and threats

Press Space in open ground to jump or while approaching a low fence to vault. Jumping, vaulting and landing can alert nearby infected through sound or sight. Both actions consume stamina. Ctrl performs a dodge on the ground. Low fences block ordinary movement, with openings for navigation.

Runners are faster than standard infected. Hostile human raiders patrol, detect the player, fire ranged weapons when they have a clear line of sight, reload and drop supplies when defeated. Raider gunfire can also draw infected toward the raider. Yellow radar contacts indicate raiders.

## world

The territory contains 81 procedurally generated terrain chunks, with forests, farms, industrial areas, quarry, suburbs and military installations. Nine marked locations include the three mission targets and extraction. Terrain streams around the player. The original survival operation is a single run. Story checkpoints and sandbox expeditions save independently. Loadout/profile and survival best score also persist locally.

## GitHub Pages

Settings → Pages → Deploy from a branch → `main` → `/ (root)` → Save.

## audio credits

Real firearm recordings: The Free Firearm Sound Library by Ben Jaszczak, Brian Nelson, Kevin Heras and Matthew Nanney, licensed CC0. Source: https://lpc.opengameart.org/content/the-free-firearm-sound-library . Files obtained from https://github.com/petroulacl/fps-asset-kit/tree/main/sfx/firearm_sfx and trimmed and converted to mono 32 kHz PCM for browser playback. The ambient score remains the original procedural Dead Signal soundtrack.
