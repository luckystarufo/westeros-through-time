## What changed
<!-- e.g. "Add character: Arya Stark", "Fix Hardhome date", "New event type: poisoning", "Replace a broken clip" -->

## Checklist (see CONTRIBUTING.md)
- [ ] `python3 tools/build_data.py --check` passes (no errors)
- [ ] I committed the rebuilt `web/data/story.json` and `web/data/timeline.js`
- [ ] New text is in my own words (not copied from books, scripts or wikis)
- [ ] I looked at it in the browser (new animations: also in the scene lab); a new clip plays in my browser
- [ ] New pictures are credited with a `wiki` link, and I ran `python3 tools/make_credits.py`
- [ ] No video, audio or secret files are included
- [ ] Facts I checked are marked `"verified": true`; everything else stays `false`
