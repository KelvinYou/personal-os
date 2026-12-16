# Pitfalls seen on the first run (2026-12-14)

| Symptom | Cause | Do instead |
|---|---|---|
| Codex sits on "Reading prompt from stdin…" for 10+ min | `codex exec -i ref.png "prompt"`: `-i` takes several files and swallows the prompt | `--image ref.png - < prompt.txt` |
| `unexpected argument '--image prompts/ref.png'` | flag and path stored in one quoted shell variable | pass `--image` and the path as two words |
| Reel is 269 s instead of 17 s | `-loop 1` input + `zoompan d=n` multiplies frames | one still per input (as `make_reel.py` does) |
| Signup/post flow restarted from scratch | relaunched Instagram with `am start` | bring it back with the recent-apps switcher or leave it in front |
| Hashtags 6–10 lose their `#` | Instagram caps captions at 5 hashtags (since 2025-12) | write 5 |
| Chinese text missing after `adb shell input text` | stock adb input is ASCII only | `phone.py type` / `type-file` (ADBKeyboard, restores Sogou after) |
| X ignores the whole typed text, no error | X drops long ADBKeyboard broadcasts (20+ chars), and focus can vanish after an IME switch | `phone.py type` sends 10-char code-point chunks; tap the field again if the cursor is gone |
| X rejects the IG username | X handles: max 15 chars, letters/digits/underscore only | `@gr_nutrinotes` (was `@gr_antiinflam`) |
| Shell error on `input text '%s|%s…'` | `|` reached the device shell unquoted | wrap the whole `input text '…'` in one quoted string, or use `phone.py type` |
| Carousel cut to a wide crop | Instagram defaults to the first image's square/landscape crop | Ratio → Portrait before Next |
| Threads gallery picked the Reel video as page 1 | the video thumbnail looks exactly like the cover; Threads shows the duration only small in a corner | zoom the full-res screenshot before selecting; images come in the order tapped (numbers on tiles) |
| Facebook rejects the Page name `GR的抗炎日记` | Page names may not have all-caps words | `Gr 营养笔记 Nutrition Notes` (renamed 2026-12-16; name changes are in Accounts Centre > Profiles > Page setup, from the main profile) |
| Facebook Create does nothing | a toast "attempted to create too many Pages recently" flashes for 2 s | wait 15 min without retrying; check Your Pages for a duplicate first |
| No Trial Reel option | new accounts may not have it yet | post as a normal Reel, note it in the report |
| Xiaomi security-scan screen covers the app | MIUI scans a freshly installed app | press Back once; never tap Install on ads there |
| Search for a broad topic returns teaching worksheets | `健康教学` matches kindergarten lesson plans | specific keywords plus 教程 / 营养师 / 误区 |
| User tab reveals naming patterns | — | XHS "用户" tab: big accounts name a person (爱跑步的李老师), topic-only names stay tiny |
| Credit `@Name中文` tags a stranger | IG/Threads link `@Peggy` to an unrelated account; CJK isn't allowed in handles | credit without `@` ("XHS creator Peggy许解婕") |
| Facebook caption stops after the first line and a "finish your post later?" sheet appears | `phone.type_text` presses Enter (keyevent 66) between lines; the FB composer treats it as leaving the field | send the newline as a character inside `ADB_INPUT_CHARS` (code point 10), then compare the field text with the caption file |
| IG Share asks "Share this post to Facebook too?" | it links IG to the page admin's *personal* profile | tap Not now; cross-post to the FB Page via Accounts Center only |
| Reel edges cut off, feels like a slideshow | page fills 1080 px, zoompan crops 3.5 %, IG buttons cover the right edge | keep text inside the safe zone, beats under 1 s, add trending audio in-app |
| Pages land in the wrong order in a picker | galleries sort by file time, and Codex finishes pages out of order | `phone_post.py stage`: fresh album, push last page first, 1.2 s apart |
| Grid selection drifts after a tap | IG's grid scrolls and re-flows on every selection | re-read `ui` after each tap and pick the first unselected item in the post's own album |
| "Save to drafts?" pops up mid-flow | Back pressed when the keyboard was already hidden | check `mInputShown` before Back (`phone_post.hide_keyboard`) |
| Album missing from the picker sheet | sheets list a few albums; the rest sit under See all | `pick_album` opens See all and scrolls |
| X compose button not found by text | X's floating button has no label | tap it by position (88.8 % width, y 2020 on 1080x2340) |
| First 10 characters of a caption land at the end | the cursor moved right after the IME switch | 2 s pause after switching to ADBKeyboard; `caption_matches` requires the field to *start* with the caption |
| `ui` returns nothing on IG | a system dialog ("Rate Instagram") sits on top and is not in the app's tree | screenshot once, tap "No, Thanks" by position |
| `phone_post.py threads` times out on "Add a topic" | Threads renamed it "Tag community" (2026-12-16), and the label is not in the uiautomator tree | scroll the composer to the top, tap the grey "Tag community" text beside the username by position, then type the topic in "Search topics" |
| Threads "AI content" check fails although labelled | the tag sits below the images, off-screen | read the ⋯ menu: "Remove AI label" means it is on |
| `input text` types nothing for a Chinese topic | adb `input text` is ASCII only | `phone.type_text` (ADBKeyboard) for topics like 美食 |
| `phone.py push file /sdcard/Movies/x` lands in `/sdcard/Pictures/sdcard/Movies/x` | the dir argument is relative to Pictures | pass a bare folder name (`push reel.mp4 GR04reel`) |
| `tap-text "Select track …"` times out in IG's audio picker | track rows carry the label in content-desc only | tap the row by bounds from `ui`, then tap → on the preview bar |
| "Upload at highest quality" stays off after tapping its bounds | the switch node is not clickable and reports `checked=False` | tap the toggle thumb by position and confirm with a screenshot |
| New Reel missing from the profile Reels tab right after Share | the grid is cached for a few minutes | check Home: "Posted! Nicely done." means it is live |
