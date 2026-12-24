#!/usr/bin/env python3
"""Where the raw key art comes from: ElevenLabs flow 6itEwJpdR17ZXVRCvYaq, model gpt-image-2.5-sunburst, quality medium.

To fetch the paintings again: call creative_get_flow_run_status with the flow id and the `session` ids below, save the
result to a file and run /home/claude/work/fetch.py on it with the names in the same order. Then scenes_build.py.
To repaint one: creative_generate_image with its prompt and size (`wired` = the node to pass as connect_from).
Prices are what each picture cost. A wired picture costs about 240 credits extra, whatever the size of the reference;
two pictures side by side on one 3:1 canvas cost less than one 3:2 picture."""

FLOW = "6itEwJpdR17ZXVRCvYaq"
MODEL = "gpt-image-2.5-sunburst"

PAINTINGS = {
    "title_a": {
        "session": "qLYxQKLdlz3N0uaqDXTo", "node": "4fdWX7125t1jRNOWYi0E", "size": (1440, 960), "credits": 160, "transparent": False,
        "wired": "LLvaG2N2kbY5olWkhk0J (hero sheet)",
        "prompt": """Title screen key art for a premium pixel-art indie game: the basement of a sleepless conspiracy theorist at 3 a.m.

THE MAN is exactly the man on the reference sheet, the same person: crumpled tin-foi""",
    },
    "wall_a": {
        "session": "TXnFPG3qvudc6ak6Eb8q", "node": "amYG5w3AVdrEUgKBLilV", "size": (1440, 960), "credits": 39, "transparent": False,
        "prompt": """Full-screen background for a premium pixel-art indie game: a conspiracy theorist's evidence wall, seen straight on and flat, no perspective, no person.

A big, dark, worn cork board in a rough wooden""",
    },
    "logo_a": {
        "session": "obLCC6tRGTsFUQQNHYeK", "node": "6zhJMQ9C3pWGdSB4ZAk7", "size": (1440, 480), "credits": 42, "transparent": True,
        "prompt": """Game logo wordmark, alone on a fully transparent background, nothing else in the picture.

EXACT TEXT, verbatim, one single word of twelve letters, no extra characters, no substitutions: DOOMSCROLLER""",
    },
    "monitor_a": {
        "session": "o8hZR4kEk33oYtUmwHT6", "node": "li1sSYy1GdSjfH71Hbko", "size": (1440, 960), "credits": 77, "transparent": False,
        "prompt": """Full-screen picture for a premium pixel-art indie game: the front of a fat old beige CRT computer monitor seen dead straight on, perfectly frontal, no perspective. It fills the whole picture; its plas""",
    },
    "ep1_a": {
        "session": "bITDWPengTZdGomiDzVC", "node": "aYisulFOWrx9A28fywIp", "size": (1440, 960), "credits": 77, "transparent": False,
        "prompt": """Pulp-thriller key art for one episode of a premium pixel-art indie game. A plague laboratory in a Siberian blizzard, deep night, thirty degrees below zero.

SCENE: on a low snowy rise in the right hal""",
    },
    "ep2_a": {
        "session": "0UJ5Vrnm1AIyATs7GToa", "node": "iJ3Fg0GdbR0h4PrUGeje", "size": (1440, 960), "credits": 77, "transparent": False,
        "prompt": """Pulp-thriller key art for one episode of a premium pixel-art indie game. The instant before a blast: an old earth-covered ammunition bunker in an Iowa cornfield at deep blue dusk.

SCENE: in the middl""",
    },
    "ep3_a": {
        "session": "ZRXt9WoYXnufVAYEgDn1", "node": "ZgmL4ViH7YiOh6z73LDt", "size": (1440, 960), "credits": 77, "transparent": False,
        "prompt": """Pulp-thriller key art for one episode of a premium pixel-art indie game. A lone rover wheel for sale on the Moon.

SCENE: one single big metal wheel of a lunar rover stands upright on its own in fine""",
    },
    "ep4_a": {
        "session": "kJByeC7Vn81WBDvO2wg8", "node": "dwMOhbdAcWRsg7PG07P8", "size": (1440, 960), "credits": 77, "transparent": False,
        "prompt": """Pulp-thriller key art for one episode of a premium pixel-art indie game. A nuke-sniffing plane over a closed city.

SCENE: a big, old, plain grey four-engined military jet with swept wings and a T-les""",
    },
    "ep5_a": {
        "session": "th5mtajNRMLtJtAzrWGy", "node": "ZdaO2RLmpaCs2fWFs0Al", "size": (1440, 960), "credits": 77, "transparent": False,
        "prompt": """Pulp-thriller key art for one episode of a premium pixel-art indie game. Something got into the server hall.

SCENE: an endless, dark data-centre aisle in strict one-point perspective, two walls of ta""",
    },
    "ep6_a": {
        "session": "5m2PZfRLMAezhqVJz31n", "node": "G5yjYV1kKY8KbqwrOpk7", "size": (1440, 960), "credits": 77, "transparent": False,
        "prompt": """Pulp-thriller key art for one episode of a premium pixel-art indie game. The billionaires' escape hatch.

SCENE: a jungle hillside at night in heavy rain, seen from above at a steep three-quarter angl""",
    },
    "duo_lineup_crawl_a": {
        "session": "Fi8CNVzAUKDY2Qrd5c5S", "node": "ehRAnUABgYhiHBoec7F8", "size": (2880, 960), "credits": 60, "transparent": False,
        "prompt": """Two separate full-screen pictures for a premium pixel-art indie game, side by side on one wide canvas. The LEFT HALF is picture 1, the RIGHT HALF is picture 2. Both halves are exactly equal in size an""",
    },
    "duo_basement_a": {
        "session": "qN1sbFEiIEC8gY8nWOmz", "node": "7Li18BwAtFl5TxxgdQSj", "size": (3840, 1280), "credits": 321, "transparent": False,
        "wired": "4fdWX7125t1jRNOWYi0E (title_a)",
        "prompt": """Two versions of ONE AND THE SAME picture for a premium pixel-art indie game, side by side on one wide canvas. LEFT HALF = version 1, the door is shut. RIGHT HALF = version 2, the door is open. Both ha""",
    },
    "duo_file_news_a": {
        "session": "4sf3ZLU6aW09SNlqVsKL", "node": "nKaECQ1vMXFOGZdPCg0e", "size": (3840, 1280), "credits": 79, "transparent": False,
        "prompt": """Two separate full-screen pictures for a premium pixel-art indie game, side by side on one wide canvas. The LEFT HALF is picture 1, a night picture. The RIGHT HALF is picture 2, a morning picture. Both""",
    },
    "stringset_a": {
        "session": "rITyyWEpa4y8N3XD8Rss", "node": "O2QgPaq1ukgS2MwS4REa", "size": (1440, 480), "credits": 42, "transparent": True,
        "prompt": """Sprite sheet of small flat props for a pixel-art game, on a fully transparent background. Two rows. Every object stands alone with wide empty gaps around it, nothing overlaps, nothing touches, no shad""",
    },
}

if __name__ == "__main__":
    for name, p in PAINTINGS.items():
        print(f"{name:20} {p['size'][0]}x{p['size'][1]} {p['credits']:4} credits  session {p['session']}")
    print("total", sum(p["credits"] for p in PAINTINGS.values()), "credits")
