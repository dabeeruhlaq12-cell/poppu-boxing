# Poppu boxing

A slapstick 3D boxing game for one or two players, in plain three.js. No build step.

Dodge a big punch and your rival spins around. Hit the poppu (hips) for bonus points. Every so often the fight stops for flowers, a gravity failure, or a nap under one blanket.

- **Two players, one phone** (or keyboard: `Q W E A S` and `U I O J K`)
- **Two phones online**: open "Do phone, online" and send the link. Everyone with the same `?r=` code is in the same room. Moves travel over Supabase Realtime broadcast; nothing is stored.
- **Solo**: four opponents

Run it with any static server, for example `python3 -m http.server`.

## Credits

Bodies, skins, hair and clothes are derived from MakeHuman assets (CC0). Sound effects start from CC0 recordings (Kenney, OpenGameArt, Freesound); the music is generated. three.js and supabase-js are MIT.

## Chudail daud

`race.html` is a second game on the same site: a two-player night race with hurdles, pranks and a flying witch. It works on one phone, on two phones by link, or against the computer. It shares the characters, sounds and online room code with the boxing game.
