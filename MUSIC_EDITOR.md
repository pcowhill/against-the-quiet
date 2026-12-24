# Score studio

Open **Sandbox → Music editor**. Desktop is recommended.

1. Select a song. Built-in opens the bundled notes. Local indicates a saved variation. Unsaved means the current edits are in memory. A project keeps one local variation per song per version.
2. Choose a musician, sound and solo path. M mutes a track and S isolates one. The guitar sound also sets its playable tier. Redline exposes every tier. Common notes remain available on both branches.
3. Click a section to seek and set loop bounds. Click a beat on the ruler to seek. Loop uses inclusive bar numbers. Play or pause with Space. Stop returns to the beginning or loop start. Zoom changes horizontal resolution. Scroll the roll in both directions. Percussion rows use kit names.
4. Select a note. Drag its body to move time and pitch or its right edge to change length. Choose a snap from quarters through thirty-seconds. Change Beats, Velocity and guitar minimum tier in the inspector. Double-click empty space to add. Stack pitches vertically to make chords. Delete removes the selection. Undo and redo use buttons or Ctrl/Cmd+Z and Shift+Ctrl/Cmd+Z. Edits during playback restart preview at the cursor. Seeking skips attacks before the cursor.
5. **Save local** stores an expanded score. **Test in sandbox** saves and preselects that song and Local. Match your band and solo path, then start the gig. Normal progression always uses bundled material. Reloading preserves the saved variation. Reset sandbox returns the selector to Built-in.
6. **Export** downloads the working JSON even before saving. **Import** requires the matching song selected. It replaces the editable notes and can be undone. **Restore** asks before deleting the saved copy. Back asks before discarding edits. Keep exported backups before clearing site data.

## Promote an edit

Review the JSON diff, rights and tempo. For an expanded export, save the file as src/music/sidewalk.edited.json, import it as edited in songs.ts and add the following after the songs array initialization. Adjust the index for hours (1) or relay (2).

```ts
songs[0] = parseSong(0, JSON.stringify(edited))
```

This promotes that mission only. The relay is a separate score created before this replacement. Update its export independently to carry edits across. For small compact source changes, edit the original pitch, velocity or accent rows instead. The expanded form preserves custom gates and lanes. Keep the original reviewed material in Git. Run npm test, npm run build and the browser suite. Check both branches, missing roles and the one-string. Clear or restore any stale local version when checking a newly bundled song.

The studio edits notes within fixed song forms. It does not edit the underlying sample recordings, gestures, global fill template or campaign. Touch playback and inspection are useful, but detailed editing assumes a mouse.
