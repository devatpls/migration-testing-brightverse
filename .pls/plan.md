

## Goal
Make the How-to-Play video players actually honor the `startTime` (and add `endTime`) — so videos start at the configured timestamp and stop at the configured trim end, instead of playing the whole raw clip with a seekbar that lets users scrub anywhere.

## Root cause

In `GameGuideSections.tsx` the `<video>` is rendered as:
```tsx
<video src={`${section.videoSrc}${section.startTime ? `#t=${section.startTime}` : ''}`} controls preload="metadata" />
```

Two problems:
1. **`#t=N` is only a seek hint, not a trim.** Browsers seek to `N` on first load, but `controls` lets users scrub back to `0`. After a page interaction or remount, many browsers ignore the fragment and start at 0 anyway.
2. **There is no `endTime`** — the rest of the clip past the intended segment plays through to the end.

So the configured `startTime: 7 / 16 / 10 / 11` values are effectively cosmetic.

## Fix

### 1. Extend the config schema
In `src/components/tournament/gameGuideConfig.ts`:
- Add `endTime?: number` to `GameGuideSection`.
- Set `endTime` for each existing video section based on actual clip length (admin to confirm exact values; will use sensible defaults and surface a comment so they can tweak):
  - FC 25 host: `startTime: 7` → add `endTime` (placeholder, will ask user for the real end seconds for each)
  - Tekken 8 host: `startTime: 16` → add `endTime`
  - Valorant PC host: `startTime: 10` → add `endTime`
  - FC 26 host: `startTime: 11` → add `endTime`

### 2. Build a `TrimmedVideo` component
Replace the inline `<video>` in `GameGuideSections.tsx` with a small component that actually enforces the trim:

- Use a `ref` to the `<video>`.
- On `loadedmetadata`: `video.currentTime = startTime`.
- On `seeking`: if `currentTime < startTime` → snap to `startTime`; if `currentTime > endTime` → snap to `endTime` and pause.
- On `timeupdate`: if `currentTime >= endTime` → pause and snap to `endTime` (or loop back to `startTime`, configurable; default = pause at end).
- Keep `controls` so users can play/pause and scrub **within** the trimmed window.
- Add `playsInline preload="metadata"` and a poster generated from the first frame past `startTime` (optional; skip if it complicates things).

Effect: the seekbar still shows the full clip, but the playhead is clamped to `[startTime, endTime]`. Users can't watch the unrelated lead-in or trailing footage.

### 3. (Optional, deferred) Hide the absolute timeline
A nicer UX is to hide native controls and render a custom seekbar that only spans `[startTime, endTime]`, so the user sees "0:00 → 0:25" instead of "0:07 → 0:32 of 1:14". Out of scope for this pass — the clamp behavior alone fixes the reported issue. Will note as a follow-up.

### Files touched
- `src/components/tournament/gameGuideConfig.ts` — add `endTime` field + values for the 4 existing video sections
- `src/components/tournament/GameGuideSections.tsx` — replace inline `<video>` with new `TrimmedVideo` component (kept in the same file or a tiny sibling, no separate file needed)

### Question I'll need answered before I implement
I don't know each clip's intended end timestamp. I'll either:
- (a) ask you for the exact end seconds per video, or
- (b) just enforce `startTime` clamping now and leave `endTime` undefined per section (only the start gets fixed; nothing trims the tail) — you can fill in `endTime` later in the config.

Default if you don't specify: I'll go with **(b)** — implement both fields, wire start clamping immediately, and leave `endTime` empty in the config with a `// TODO: set end timestamp` comment per section so you can drop in values without code changes.

### Out of scope
- Re-encoding the source MP4s to physically trim them.
- Custom seekbar UI showing only the trimmed window.
- YouTube embed trimming (already supports `&start=` via URL; would need `&end=` too — happy to add if you confirm any guides use YouTube; currently none do).

