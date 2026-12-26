# Where the people come from

Everything below is free for any use, also commercial. Nothing of it shows a real person. All program code in this folder is our own; no code of the projects named here was copied or run.

| What | From | License | Used for |
|---|---|---|---|
| Base mesh `hm08`, shape targets, face expression targets, bones and weights (`game_engine`), region masks (`mpfb_lips.jpg`, `mpfb_fingernails.jpg`) | https://github.com/makehumancommunity/mpfb2, folder `src/mpfb/data` | CC0 1.0 (their `LICENSE.md`, part C, and `LICENSE.ASSETS.md`: base mesh, targets, textures, clothes, rigs, poses; each file says "explicitly released as CC0 in september 2020") | the bodies, faces, blinking, fright |
| "hm08-mh_system_CC0" (MakeHuman's own clothes, shoes, hair, eyes, lashes, eyebrows, skins) | https://github.com/Makehuman-2/MH2_Asset_Repository_CCO, release `CC0` | CC0 1.0 (repository `LICENSE`; `manifest.json` names CC0 for each item) | shapes and fold maps of shirts, trousers, skirt, shoes 01 and 02; hair short02, short03, short04, long01, ponytail01, afro01; skins; eyes; upper lashes; eyebrows |
| "hm08-dresses_pk1_CC0": camisole dress with full skirt, by MargaretToigo | same release | CC0 1.0 (manifest) | the summer dress |
| "legacy-community_hair_pack1_CC0": curled under bob (MargaretToigo), bob02 alternative | same release | CC0 1.0 (manifest) | two haircuts |
| "hm08-CC0_Footwear_pk": ballet flats, mj cloth shoes, by MargaretToigo | same release | CC0 1.0 (manifest) | two pairs of shoes |
| Motion recordings 07_01, 16_35, 18_08, 19_08, 35_01, 35_17, 09_03, 79_73, 104_19, 105_31, 111_28, 113_21, 139_09, 139_16, 140_08 | Carnegie Mellon University Graphics Lab, mocap.cs.cmu.edu, as BVH files by B. Hahne: https://github.com/una-dinosauria/cmu-mocap | not CC0, but as clear: "This data is free for use in research and commercial projects worldwide." (`READMEFIRST.txt`, quoted from mocap.cs.cmu.edu). They ask, but do not demand, that publications name the source: "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217." | walking, jogging, running, standing, talking, listening, fright, ducking, falling, getting up |
| `rest-pose.glb` (a T-pose, used as the common measure for all bones) | https://github.com/Mesh2Motion/mesh2motion-app | CC0 1.0 (`LICENSE-CC0.MD`: models, rigs, animations) | no motion of it ships |

Our own work, not from any source: how the clothes hang (`drape.py`: eight of the shirts, the long trousers, the cap man's shorts and the skirt get the room of sewn cloth, fall onto the standing body and are turned back into the stored pose; short sleeves stay as they were sewn; the solver is in `tools.c`), glasses, cap, hood, the cut of sleeves and legs, the very short hair (a coat over the scalp), the painted beard, the locks and curls that make the hair (`locks.py`, their strands are painted by `paint.py`; the hair shapes of the library only lie below them as a dark layer) and the finger poses.

What is NOT used: MakeHuman's own pictures of T-shirts (they carry its logo) and of sport shoes (photographs of brands). Colors of cloth, patterns, leather, sport shoes, cap and hood are painted by `paint.py`; from the CC0 pictures only the light and dark of denim, khaki, leather and laces and the fold maps are taken.
