#!/usr/bin/env python3
"""Tests for tools/worlds.py: the real world-4 map, and every error path on bad input.

Usage: python3 tools/test_worlds.py   (exits 1 on any failure)
"""
from __future__ import annotations

import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import worlds  # noqa: E402

REAL = (worlds.WORLDS / "world-04.yaml").read_text()
NAMES = (worlds.WORLDS / "worlds.yaml").read_text()
results: list[tuple[str, bool, str]] = []


def run(files: dict[str, str | bytes | None]) -> list[str]:
    with tempfile.TemporaryDirectory() as tmp:
        d = Path(tmp)
        (d / "generated").mkdir()
        (d / "README.md").write_text("ignored")
        for name, text in {"worlds.yaml": NAMES, **files}.items():
            if text is None:  # left out
                continue
            if isinstance(text, bytes):
                (d / name).write_bytes(text)
            else:
                (d / name).write_text(text)
        _, errors = worlds.build(d, worlds.CURRICULUM)
        return errors


def expect_error(name: str, files: dict[str, str | bytes | None], fragment: str) -> None:
    try:
        errors = run(files)
    except Exception as e:  # a traceback is a failure: errors must be reported, not raised
        results.append((name, False, f"raised {type(e).__name__}: {e}"))
        return
    ok = any(fragment in e for e in errors)
    results.append((name, ok, "" if ok else f"expected {fragment!r} in {errors}"))


def real(old: str, new: str) -> dict[str, str]:
    assert old in REAL, old
    return {"world-04.yaml": REAL.replace(old, new, 1)}


def main() -> None:
    out, errors = worlds.build()
    w4 = out["worlds"][3]["map"]
    stalls = [s for t in w4["towns"] for s in t["stalls"]]
    results.append(("real map is valid", errors == [], str(errors)))
    results.append(("real map: 5 towns, 29 stalls", (len(w4["towns"]), len(stalls)) == (5, 29), ""))
    results.append(("real map: 9 open on arrival", sum(s["open_on_arrival"] for s in stalls) == 9, ""))
    results.append(("real map: the ring road's four ways, from both its ends",
                    [(r["from_town"], r["to_town"]) for r in w4["roads"]] == [("hearthbake", "cogsworth"), ("port-ledger", "compass-point"), ("cogsworth", "fairgrounds"), ("compass-point", "fairgrounds")], ""))
    results.append(("real map: a town opens after three stalls", {t["opens_after"] for t in w4["towns"]} == {3}, ""))
    games = {t["id"]: t["games"] for t in w4["towns"]}
    kinds = [g["kind"] for g in games["hearthbake"]]
    results.append(("real map: 20 games in Octus Valley", len(kinds) == 20, ""))
    results.append(("real map: 6 touches, 5 toys, 5 puzzles, 4 pranks", [kinds.count(k) for k in worlds.GAME_KINDS] == [6, 5, 5, 4], ""))
    port = [g["kind"] for g in games["port-ledger"]]
    results.append(("real map: 4 touches, 3 puzzles and 2 pranks in Port Myriad", [port.count(k) for k in worlds.GAME_KINDS] == [4, 0, 3, 2], ""))
    wheel = [g["kind"] for g in games["cogsworth"]]
    results.append(("real map: 6 touches, 4 puzzles and 2 pranks in Evenwheel", [wheel.count(k) for k in worlds.GAME_KINDS] == [6, 0, 4, 2], ""))
    fair = [g["kind"] for g in games["fairgrounds"]]
    results.append(("real map: 4 touches, 4 puzzles and 2 pranks in Fourfair", [fair.count(k) for k in worlds.GAME_KINDS] == [4, 0, 4, 2], ""))
    point = [g["kind"] for g in games["compass-point"]]
    results.append(("real map: 4 touches, 4 puzzles and 2 pranks in Eulerwick", [point.count(k) for k in worlds.GAME_KINDS] == [4, 0, 4, 2], ""))
    results.append(("real map: no other town of World 4 has games", sum(map(len, games.values())) == 61, ""))
    results.append(("worlds 4 and 9 have a map", [w["world"] for w in out["worlds"] if w["map"]] == [4, 9], ""))
    w9 = out["worlds"][8]["map"]
    counts = {t["id"]: (len(t["stalls"]), sum(s["open_on_arrival"] for s in t["stalls"])) for t in w9["towns"]}
    results.append(("world 9: each town's stalls, and at least one open on arrival in each",
                    counts == {"equations": (9, 2), "quadratics": (8, 1), "functions": (9, 1), "growth": (8, 2), "data": (6, 3)}, str(counts)))
    kinds = {t["id"]: [g["kind"] for g in t["games"]] for t in w9["towns"]}
    results.append(("world 9: 5 touches, 3 puzzles and a prank in Halflife Hollow, and no other games",
                    [kinds["growth"].count(k) for k in worlds.GAME_KINDS] == [5, 0, 3, 1] and sum(map(len, kinds.values())) == 9, ""))
    results.append(("real maps: 4 and 9 links between towns", (len(w4["links"]), len(w9["links"])) == (4, 9), ""))

    expect_error("empty file", {"world-04.yaml": ""}, "`world` must be the integer 4")
    expect_error("list at top", {"world-04.yaml": "- 1\n"}, "`world` must be the integer 4")
    expect_error("world is a bool", {"world-01.yaml": "world: true\ntowns: []\n"}, "`world` must be the integer 1")
    expect_error("world does not match file", real("world: 4", "world: 5"), "`world` must be the integer 4")
    expect_error(".yml file", {"world-04.yml": REAL}, "expected world-NN.yaml")
    expect_error("stray file", {"notes.txt": "x"}, "expected world-NN.yaml")
    expect_error("bad yaml", {"world-04.yaml": "world: 4\nname: [\n"}, "world-04.yaml:")
    expect_error("duplicate key", real("        job: Load a ship", "        job: x\n        job: Load a ship"), "duplicate key 'job'")
    expect_error("unhashable key", {"world-04.yaml": "world: 4\n? [a, b]\n: 1\n"}, "a key must be a plain value")
    expect_error("not UTF-8", {"world-04.yaml": b"world: 4\nname: \xff\xfe\n"}, "not UTF-8 text")
    expect_error("nested too deeply", {"world-04.yaml": "world: 4\nname: " + "[" * 5000 + "]" * 5000 + "\n"}, "nested too deeply")
    expect_error("towns is a mapping", {"world-04.yaml": "world: 4\ntowns: {a: 1}\n"}, "`towns` must be a non-empty list")
    expect_error("towns empty", {"world-04.yaml": "world: 4\ntowns: []\n"}, "`towns` must be a non-empty list")
    for bad in ("0", "10", "true", "two", "2.5"):
        expect_error(f"opens_after: {bad}", real("    subject: Big numbers\n", f"    subject: Big numbers\n    opens_after: {bad}\n"), "`opens_after` must be a whole number from 1 to 9")
    results.append(("a town may say how many stalls open it", run(real("    subject: Big numbers\n", "    subject: Big numbers\n    opens_after: 2\n")) == [], ""))
    way = "  - { from: hearthbake, to: cogsworth }\n"
    expect_error("no roads", real("roads: #", "ways: #"), "missing")
    expect_error("roads is a mapping", {"world-04.yaml": "world: 4\nroads: {a: 1}\n" + REAL[REAL.index("towns:\n"):]}, "`roads` must be a non-empty list")
    expect_error("a road to a town that isn't there", real(way, "  - { from: hearthbake, to: nowhere }\n"), "'nowhere' is no town of this world")
    expect_error("a road to where it starts", real(way, "  - { from: hearthbake, to: hearthbake }\n"), "goes nowhere")
    expect_error("a road twice, the other way", real(way, way + "  - { from: cogsworth, to: hearthbake }\n"), "have a road already")
    expect_error("a town on no road", real("  - { from: cogsworth, to: fairgrounds }\n  - { from: compass-point, to: fairgrounds }\n", ""), "fairgrounds is on no road")
    expect_error("roads that only go round", real(way, way + "  - { from: fairgrounds, to: hearthbake }\n").copy() | {"world-04.yaml": REAL.replace(way, way + "  - { from: fairgrounds, to: hearthbake }\n  - { from: fairgrounds, to: port-ledger }\n", 1)}, "no road comes to hearthbake")
    expect_error("unknown world key", real("world: 4\n", "world: 4\ncolour: blue\n"), "unknown keys ['colour']")
    expect_error("a map names its world", real("world: 4\n", "world: 4\nname: X\n"), "unknown keys ['name']")
    results.append(("every world has a name and a line", all(w["name"] and w["about"] for w in out["worlds"]), ""))
    results.append(("world 4 is Tessera", out["worlds"][3]["name"] == "Tessera", ""))
    for name, old, new, fragment in (
        ("world without a name", "  name: Tally\n", "", "missing ['name']"),
        ("null world name", "name: Tally", "name: null", "`name` must be a non-empty one-line string"),
        ("two worlds, one name", "name: Tally", "name: Tessera", "another world is called 'Tessera'"),
        ("two worlds, one name but for capitals", "name: Tally", "name: tessera", "another world is called 'Tessera'"),
        ("world without a line", "  about: Counting, tens and ones, shapes\n", "", "missing ['about']"),
        ("null line", "about: Counting, tens and ones, shapes", "about: null", "`about` must be a non-empty one-line string"),
        ("unknown key in a world's row", "  name: Tally\n", "  name: Tally\n  colour: blue\n", "unknown keys ['colour']"),
        ("a world that is a bool", "world: 1\n", "world: true\n", "no such world in the curriculum"),
        ("a world that is text", "world: 1\n", "world: one\n", "no such world in the curriculum"),
        ("a world listed twice", "world: 1\n", "world: 2\n", "world 2 is listed twice"),
        ("a world left out", "world: 1\n", "world: 2\n", "world 1 is missing"),
        ("a world too many", "world: 12", "world: 13", "no such world in the curriculum"),
    ):
        assert old in NAMES, old
        expect_error(name, {"worlds.yaml": NAMES.replace(old, new, 1), "world-04.yaml": REAL}, fragment)
    expect_error("worlds.yaml is missing", {"worlds.yaml": None, "world-04.yaml": REAL}, "worlds.yaml: missing")
    expect_error("a row that is not a mapping", {"worlds.yaml": NAMES + "- 13\n", "world-04.yaml": REAL}, "world #13: must be a mapping")
    expect_error("two towns, one name", real("name: Eulerwick", "name: fourfair"), "two towns are called 'fourfair'")
    expect_error("a town with its world's name", real("name: Eulerwick", "name: Tessera"), "has its world's name")
    expect_error("worlds.yaml is a mapping", {"worlds.yaml": "a: 1\n"}, "must be a list of worlds")
    expect_error("worlds.yaml is empty", {"worlds.yaml": ""}, "must be a list of worlds")
    expect_error("town not a mapping", {"world-04.yaml": "world: 4\ntowns: [3]\n"}, "town #1: must be a mapping")
    expect_error("town missing stalls", real("    stalls:\n      - id: counting-house", "    stall:\n      - id: counting-house"), "missing ['stalls']")
    expect_error("stall missing skill", real("        skill: w04.nbt.place-value-ten-times\n", ""), "missing ['skill']")
    expect_error("stall missing name", real("        name: Counting House\n", ""), "missing ['name']")
    expect_error("stall skill not a string", real("skill: w04.nbt.place-value-ten-times", "skill: 7"), "`skill` must be a non-empty one-line string")
    expect_error("empty job", real("job: Share a boatload of crates evenly among the trucks, for example 137 among 4.", "job: ''"), "`job` must be a non-empty one-line string")
    expect_error("id with trailing newline", real("id: weigh-station", 'id: "weigh-station\\n"'), "is not a lowercase slug")
    expect_error("id with capitals", real("id: hearthbake", "id: Hearthbake"), "is not a lowercase slug")
    expect_error("duplicate stall id", real("id: harbor-board", "id: counting-house"), "duplicate stall id counting-house")
    expect_error("duplicate town id", real("id: cogsworth", "id: port-ledger"), "duplicate town id port-ledger")
    expect_error("games empty", real("    games:", "    games: []\n    x:"), "`games` must be a non-empty list")
    expect_error("game not a mapping", real("    games:", "    games:\n      - 3\n"), "game #1: must be a mapping")
    expect_error("game missing echoes", real("        echoes: bakery\n", ""), "missing ['echoes']")
    expect_error("game unknown key", real("        kind: touch\n", "        kind: touch\n        score: 1\n"), "unknown keys ['score']")
    expect_error("game unknown keys of two types", real("        kind: touch\n", "        kind: touch\n        1: x\n        zz: y\n"), "unknown keys [1, 'zz']")
    expect_error("stall called none", real("id: weigh-station", "id: none"), "can't be called none")
    expect_error("game kind unknown", real("        kind: touch\n", "        kind: quiz\n"), "is not one of touch, toy, puzzle, prank")
    expect_error("game kind a list", real("        kind: touch\n", "        kind: [touch]\n"), "is not one of touch, toy, puzzle, prank")
    expect_error("game id with capitals", real("id: duck-shuffle", "id: Duck"), "is not a lowercase slug")
    expect_error("game without a name", real("        name: Duck shuffle\n", "        name: ''\n"), "`name` must be a non-empty one-line string")
    expect_error("game without an opening line", real("        opening: Turn the crank to draw a star\n", ""), "missing ['opening']")
    expect_error("tiny touch with an opening line", real("        kind: touch\n", "        kind: touch\n        opening: Tap it\n"), "unknown keys ['opening']")
    expect_error("prank with an opening line", real("        kind: prank\n", "        kind: prank\n        opening: Knock\n"), "unknown keys ['opening']")
    expect_error("tiny touch with a dare", real("        kind: touch\n", "        kind: touch\n        dare: Tap it\n"), "unknown keys ['dare']")
    expect_error("dare too long", real("Psst! Wait for twelve bongs. Then beep!", "Psst! Wait until the clock has struck all of its twelve bongs and then beep!"), "12 words at most")
    expect_error("dare empty", real('"Psst! Wait for twelve bongs. Then beep!"', "''"), "`dare` must be a non-empty one-line string")
    expect_error("game opening too long", real("Turn the crank to draw a star", "Turn the crank and a pen draws you a star"), "8 words at most")
    expect_error("game opening a question", real("Turn the crank to draw a star", "Can you draw a star?"), "no mark at its end")
    expect_error("game echoes null", real("        echoes: bakery\n", "        echoes: null\n"), "must be a stall id or none")
    expect_error("game echoes another town's stall", real("        echoes: bakery\n", "        echoes: lighthouse\n"), "not a stall of hearthbake")
    expect_error("duplicate game id", real("id: duck-shuffle", "id: ringing-stones"), "duplicate game id ringing-stones")
    expect_error("unknown skill", real("skill: w04.nbt.round-multidigit", "skill: w04.nbt.nope"), "unknown skill w04.nbt.nope")
    expect_error("skill from another world", real("skill: w04.nbt.round-multidigit", "skill: w03.oa.mult-div-word-problems"), "is not in world 4")
    expect_error("skill twice", real("skill: w04.nbt.round-multidigit", "skill: w04.nbt.place-value-ten-times"), "is two stalls")
    expect_error("skill shared with nobody", real("        shares: surveyors-tent\n", "        shares: bakery\n"), "shares names no stall of its town")
    expect_error("skill shared with a stall of another skill", real("        shares: surveyors-tent\n", "        shares: lighthouse\n"), "shares names no stall of its town")
    expect_error("second stall of a skill that doesn't say so", real("        shares: surveyors-tent\n", ""), "is two stalls")
    waits = real("        shares: surveyors-tent\n", "        shares: surveyors-tent\n        after: surveyors-tent\n")
    results.append(("stall that waits on another of its town", run(waits) == [], str(run(waits))))
    expect_error("stall that waits on itself", real("        shares: surveyors-tent\n", "        shares: surveyors-tent\n        after: slide-repair\n"), "after names no stall of its town")
    expect_error("stall that waits on one of another town", real("        shares: surveyors-tent\n", "        shares: surveyors-tent\n        after: bakery\n"), "after names no stall of its town")
    expect_error("skill without a stall", real("skill: w04.nbt.round-multidigit", "skill: w04.nbt.place-value-ten-times"), "w04.nbt.round-multidigit has no stall")

    failed = [r for r in results if not r[1]]
    for name, ok, note in results:
        print(f"{'ok  ' if ok else 'FAIL'} {name}{'' if ok else ': ' + note}")
    print(f"{len(results) - len(failed)}/{len(results)} passed")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
