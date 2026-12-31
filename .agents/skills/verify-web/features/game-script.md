# Game Script

## Sub-features

- Select a game from the directory. The page initially shows the most recently evaluated game.
- See the latest scores on a common 0–1 scale. Repeated evaluations of the same task and policy also show a trend on that scale.
- Change the trend's task and policy with the selector. Hover a point or focus the chart and use the arrow keys for its score, sample count and time.
- See a script's stop reason and time while its stop marker exists.
- Open **运行监看** for Teamfight Tactics or Tower of Saviors. New script records appear automatically. Use **最近商店**, **最近回合**, or **最近棋盘** to jump to the newest matching record with an available frame. **上一笔**, **下一笔**, and **选择回放记录** navigate nearby events. **暂停跟随** pins the current event and **跟随最新** resumes following.
- In TFT, **回合战况** shows recorded health, gold, level, fielded units, stars, equipment counts and bench occupancy. Choose a thumbnail in **回合时间线** to pin that round and update the screen and readout together. When following a screenshotless event, the monitor can display a labelled earlier round frame from the same match.
- **识别证据** follows the latest saved TFT read. Numbered boxes identify the recognition regions on the actual input frame. Dashed boxes and **未识别** mark missing results. Select a box or result to inspect the source crop. **最新采样** resumes automatically choosing the latest source within the current stage. The evidence remains visible while a phone mirror is shared. Older rounds without reader frames show a labelled position guide with round-log values. **查看历史采样** opens any earlier available evidence.
- Choose **最近回合** to review that round's original reader frames when available. A legacy round with a supported screenshot instead shows **位置参考** on the round-end capture and labels missing log values **无读数**.
- **棋子站位** matches the numbered board markers to the recorded champion names. For older rounds, supported screenshots can recover visible health-bar positions with no champion-name association. The offline report includes the same board and its source status.
- Choose **下载证据复盘** from a TFT record to save an offline HTML report for its match. It embeds available frames, captured recognition regions and results, and logged actions in chronological order. A screenshot already removed from the Lab is shown as unavailable.
- Choose **放大原图** on a screenshot to inspect the frame in a zoomable preview. Opening the preview pins the record so incoming events leave the comparison in place.
- In Tower of Saviors, choose **显示拖珠路线** on a calibrated battle frame. In TFT, the panel labels exact shop-reader frames separately from round-end screenshots. Choose **最近商店**, or open `/game-script?game=teamfight-tactics&view=shop`, to view the TFT recognition example. Select a numbered box on the screenshot or its card-slot result to inspect the source crop. Use **显示识别框** to show or hide the annotation.
- On desktop, choose **共享手机镜像窗口** and select the existing Android mirror (such as a scrcpy window). The shared video plays locally when following the latest records. Pausing or replaying shows the selected event's stored screenshot. **结束窗口共享** ends the video.

## How to get to it (user POV)

Choose **Game Script** under **Workspace** in the sidebar. On mobile, open **Menu** first. The direct route is `/game-script`; each game has a link such as `/game-script?game=2048`.

## Driving it with drive.mjs

```bash
cd web
node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 --route /flows \
  --click "Game Script" --click "Teamfight Tactics" --expect-text "评测趋势" --read-only --label game-script-desktop
node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 --route /flows --width 320 \
  --click Menu --click "Game Script" --click "2048" --expect-text "corner" --read-only --label game-script-mobile
node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 --route /game-script?game=tower-of-saviors \
  --heading "Game Script" --expect-text "最近停止原因" --read-only --label game-script-stop
node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 --route /game-script?game=teamfight-tactics \
  --expect-text "识别证据" --expect-text "跟随最新记录" \
  --read-only --asset-strict --label game-script-tft-follow
node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 --route /game-script?game=teamfight-tactics \
  --click "最近回合" --expect-text "回合战况" --expect-text "回合时间线" --expect-text "下载证据复盘" \
  --read-only --asset-strict --label game-script-tft-round
node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 --route /game-script?game=teamfight-tactics \
  --click "最近商店" --expect-text "商店识别原帧" --expect-text "卡位 1" \
  --click "放大原图" --click "放大" --read-only --asset-strict --label game-script-tft-monitor
node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 --route '/game-script?game=teamfight-tactics&view=shop' \
  --wait-for '[aria-label="商店截图标注"]' --click "卡位 3 Karthus" --expect-text "卡位 3 的读取区域" \
  --read-only --asset-strict --label game-script-tft-shop-ocr
node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 --route /game-script?game=tower-of-saviors \
  --click "最近棋盘" --click "显示拖珠路线" --expect-text "预测 Combo" \
  --read-only --asset-strict --label game-script-tos-monitor
```

## Gotchas

- The dashboard reads the sibling Game Script Lab checkout. With no checkout it shows a source-unavailable state. The eval assertions above use the local Teamfight Tactics and 2048 logs.
- The stop reason appears only while the script's `screenshots/last-stop.txt` exists. A missing marker provides no live run status.

- The replay selector follows the recent records in `games/<id>/runlog.jsonl`. The quick links appear while a matching record has an available screenshot in that window.
- A recorded event may have no screenshot, including after the Lab prunes old captures. The monitor only reads Lab files. Its timestamps describe recorded activity. The mirrored window plays independently of the record timestamps.
