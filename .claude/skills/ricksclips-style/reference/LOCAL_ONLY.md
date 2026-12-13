# Local-only study files

53 files of the kit are kept **out of this public repository**. They are frames and transcripts taken from other creators' videos (the Ricks Clips channel and the Celyxi set references), and the kit itself marks this material as private study ("never upload, publish or send any of it anywhere"). Publishing them in a public repo would redistribute someone else's copyrighted footage.

They are still part of the integration: `KIT_MANIFEST.json` lists every one of them (marked `local-only`) with its size and SHA-256, their paths are git-ignored, and `scripts/restore_local_reference.py --from ricksclips-style-kit.zip` puts them back in place on any machine that has the original zip, checking each file against the manifest.

| Path | Files | What |
|---|---|---|
| `reference/ricks-study/sheets/*.jpg` | 39 | Contact sheets from 19 Ricks Clips videos |
| `reference/ricks-study/{chars,coaster_5s,coaster_sheet,jar_21s,jar_41s,jar_sheet}.jpg` | 6 | Frame studies from those videos |
| `reference/celyxi/{detail_frames,sheet0,sheet1,sheet2,sheet3}.jpg` | 5 | Set-quality reference frames |
| `characters/sheets/faces_vs_ricks.jpg` | 1 | Kit faces beside Ricks Clips frames |
| `reference/ricks-study/data/scripts.txt` | 1 | Transcripts of the studied videos' narration |
| `reference/triple_hook_transcript.txt` | 1 | Transcript of a third-party video on hooks |

Everything the kit measured from them (`reference/ricks-study/data/*.json`, `docs/07`, `docs/08`, `reference/kit-reports/`) is committed, so the rules and numbers are all here.
