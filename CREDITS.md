# Credits

## Cat sounds

Every cat voice in `src/assets/sfx/` is a recording of a real cat from [Freesound](https://freesound.org), released by its author under **CC0 1.0** (public domain dedication). Attribution is not required; we list the sources with thanks. Each call was cut whole with its natural tail, given a high-pass and a light de-noise, its harsh 3–5 kHz edge softened, and its loudness matched to the others. The game plays one fixed voice per event: `mew03` (home-screen cats), `mrr1` (bump), `happy1` (win), `trill1` (wake), `sad1` (lose) and `purr1` (perfect win); the other files are kept in the repository but not bundled.

| File | Use | Freesound sound | Author | License |
|---|---|---|---|---|
| `mew01.mp3` | meow | [Cat Meow3.wav](https://freesound.org/s/262314/) | steffcaffrey | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `mew02.mp3` | meow | [Begging Meow](https://freesound.org/s/732521/) | Lukey1028 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `mew03.mp3` | meow | [Small Cat Meow](https://freesound.org/s/795848/) | PolterKaist | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `mew04.mp3` | meow | [mew.wav](https://freesound.org/s/615893/) | Ayana225 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `mew05.mp3` | meow | [CatMeow_Small.wav](https://freesound.org/s/618900/) | ZJ-Davis | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `mew06.mp3` | meow | [meow-1.wav](https://freesound.org/s/686775/) | nathan-osman | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `mew07.mp3` | meow | [meow51252153 (2).ogg](https://freesound.org/s/698633/) | suicdxsaturday | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `mew08.mp3` | meow | [Fiji-meow-01.wav](https://freesound.org/s/220019/) | Chocktaw | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `mew09.mp3` | meow | [meowing_short.wav](https://freesound.org/s/461824/) | 15FPanskaDavid_Matous | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `mew10.mp3` | meow | [ANMLCat_Domestic Cat Meows 01_KVV AUDIO_FREE](https://freesound.org/s/728095/) | KVV_Audio | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `happy1.mp3` | happy meow (win) | [ANMLCat_Domestic Cat Meows 01_KVV AUDIO_FREE](https://freesound.org/s/728095/) | KVV_Audio | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `happy2.mp3` | happy meow (win) | [ANMLCat_Domestic Cat Meows 01_KVV AUDIO_FREE](https://freesound.org/s/728095/) | KVV_Audio | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `mrr1.mp3` | grumpy (bump) | [Cat Call (Meow)](https://freesound.org/s/362953/) | Jofae | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `mrr2.mp3` | grumpy (bump) | [cat meow](https://freesound.org/s/670693/) | KarapcheevGerman | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `mrr3.mp3` | grumpy (bump) | [New Cat Meow 1](https://freesound.org/s/479272/) | steffcaffrey | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `sad1.mp3` | disappointed (lose) | [Plaintive Cat Meow_2](https://freesound.org/s/868095/) | KINITØ.dev | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `trill1.mp3` | trill (waking up) | [Cat trills shortly (calm/quiet)](https://freesound.org/s/850104/) | CatPhony | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `purr1.mp3` | purr (perfect win) | [Cat short purr](https://freesound.org/s/436542/) | Mafon2 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |

## Art

The collection portraits (`src/assets/cats/`) and the nine room backgrounds (`src/assets/rooms/`) were modelled and rendered for this game in [Blender](https://www.blender.org) (Cycles). The scenes are built from code: `scripts/blender/cats.py` and `scripts/blender/rooms.py` reproduce every picture (`pip install bpy pillow`, then run the script with that Python).

Everything else (in-game cats, UI, music, UI sounds) is drawn or generated in code.
