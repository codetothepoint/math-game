#!/usr/bin/env python3
"""Validate the world town maps and build the harness's world data.

Usage:
    python3 tools/worlds.py            # validate + write specs/worlds/generated/worlds.json
    python3 tools/worlds.py --check    # validate, and fail if the generated file is stale (CI)

Reads  specs/curriculum/generated/curriculum.json, specs/worlds/worlds.yaml and world-NN.yaml.
Spec:  specs/towns-and-stalls.md §2, §4 (structure), §8 (the data file); specs/worlds/README.md.
Tests: python3 tools/test_worlds.py

Checks, for every world that has a town map:
  * worlds.yaml gives every world of the curriculum one name and one line, and no two the same name (capitals
    don't count); nor two towns of a world, nor a town and its world
  * the file is world-NN.yaml (a .yml file is an error, not ignored), its `world` is an integer
    matching the name, and no mapping repeats a key
  * every town's and stall's fields are non-empty one-line strings;
    `towns` and `stalls` are non-empty lists of mappings with exactly the documented keys
  * town ids and stall ids are lowercase slugs, unique (stall ids across the whole world)
  * every stall names a skill that exists in the curriculum and lives in that world
  * every skill of that world is one stall (no skill missing), and a second stall of the same skill says whose it shares
    (`shares`: the first one's id, in the same town)
  * a stall that is closed until the player has done well at another names it (`after`: an open stall of the same town)
  * a town's `opens_after` (optional), how many stalls of the town before it open it, is a whole number from 1 to 9
  * `roads` are the map's own (specs/towns-and-stalls.md TS-05): each joins two different towns of the world, no two towns
    twice, and every town is at the start of one or can be come to along them
  * a town's `games` (optional, specs/town-games.md TG-60) have exactly the documented keys, ids
    unique in the town, a known kind, and echo a stall of the same town or `none`
Derives (never hand-written, so the map cannot drift from the skill graph):
  * per stall: `needs` (in-world prerequisite stalls), `leads_to` (in-world dependent stalls),
    `earlier_needs` (prerequisite skills in earlier worlds)
  * `open_on_arrival`: stalls with no in-world prerequisite
  * links: town A -> town B when a stall in B needs a stall in A, with each stall pair listed
Worlds without a town map are still listed with their skills, so the harness can show them.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
CURRICULUM = ROOT / "specs" / "curriculum" / "generated" / "curriculum.json"
WORLDS = ROOT / "specs" / "worlds"
OUT = WORLDS / "generated" / "worlds.json"

SLUG_RE = re.compile(r"[a-z0-9]+(-[a-z0-9]+)*")
FILE_RE = re.compile(r"world-(\d\d)\.yaml")
NAMES = "worlds.yaml"
NAME_KEYS = {"world", "name", "about"}
WORLD_KEYS = {"world", "roads", "towns"}
ROAD_KEYS = {"from", "to"}
TOWN_KEYS = {"id", "name", "subject", "blurb", "stalls"}
STALL_KEYS = {"id", "name", "skill", "job", "decision"}
STALL_EXTRA = {"shares", "after"}  # may be left out
GAME_KEYS = {"id", "name", "kind", "echoes", "opening"}
GAME_KINDS = ("touch", "toy", "puzzle", "prank")
OPENING_WORDS = 8  # specs/town-games.md TG-27
QUIET_KINDS = ("touch", "prank")  # the kinds with no opening line (TG-27)
DARE_KIND = "prank"  # the kind a child may dare the player to (TG-33)
DARE_WORDS = 12
NO_ECHO = "none"
OPENS_AFTER = 3  # how many stalls of the town before it open a town (TS-05, TS-62), where the town says nothing else


class UniqueKeyLoader(yaml.SafeLoader):
    """A SafeLoader that refuses a mapping with the same key twice."""


def _construct_mapping(loader: UniqueKeyLoader, node: yaml.MappingNode, deep: bool = False) -> dict:
    seen = set()
    for key_node, _ in node.value:
        key = loader.construct_object(key_node, deep=deep)
        try:
            hash(key)
        except TypeError:
            raise yaml.constructor.ConstructorError(
                None, None, "a key must be a plain value", key_node.start_mark
            ) from None
        if key in seen:
            raise yaml.constructor.ConstructorError(
                None, None, f"duplicate key {key!r}", key_node.start_mark
            )
        seen.add(key)
    return yaml.SafeLoader.construct_mapping(loader, node, deep)


UniqueKeyLoader.add_constructor(
    yaml.resolver.BaseResolver.DEFAULT_MAPPING_TAG, _construct_mapping
)


def is_text(value: object) -> bool:
    return isinstance(value, str) and value.strip() != "" and "\n" not in value and value == value.strip()


def same_name(a: object, b: object) -> bool:
    """Names are what the player tells places apart by, so capitals make no difference."""
    return is_text(a) and is_text(b) and a.casefold() == b.casefold()


def is_slug(value: object) -> bool:
    return isinstance(value, str) and SLUG_RE.fullmatch(value) is not None


def check_keys(
    where: str, obj: dict, keys: set[str], errors: list[str], optional: frozenset[str] = frozenset()
) -> None:
    missing, extra = keys - set(obj), set(obj) - keys - optional
    if missing:
        errors.append(f"{where}: missing {sorted(missing)}")
    if extra:
        errors.append(f"{where}: unknown keys {sorted(extra, key=str)}")


def check_map(where: str, data: object, errors: list[str]) -> bool:
    """Structure only. True when the map is sound enough to cross-check and derive from."""
    before = len(errors)
    if not isinstance(data, dict):
        errors.append(f"{where}: must be a mapping with world, roads, towns")
        return False
    check_keys(where, data, WORLD_KEYS, errors)
    towns = data.get("towns")
    if not isinstance(towns, list) or not towns:
        errors.append(f"{where}: `towns` must be a non-empty list")
        return False
    for i, t in enumerate(towns):
        tw = f"{where}: town #{i + 1}"
        if not isinstance(t, dict):
            errors.append(f"{tw}: must be a mapping")
            continue
        check_keys(tw, t, TOWN_KEYS, errors, frozenset({"games", "opens_after"}))
        n = t.get("opens_after", OPENS_AFTER)
        if not isinstance(n, int) or isinstance(n, bool) or not 1 <= n <= 9:
            errors.append(f"{tw}: `opens_after` must be a whole number from 1 to 9")
        if "games" in t:
            check_games(tw, t["games"], errors)
        if not is_slug(t.get("id")):
            errors.append(f"{tw}: id {t.get('id')!r} is not a lowercase slug")
        for key in ("name", "subject", "blurb"):
            if not is_text(t.get(key)):
                errors.append(f"{tw}: `{key}` must be a non-empty one-line string")
        stalls = t.get("stalls")
        if not isinstance(stalls, list) or not stalls:
            errors.append(f"{tw}: `stalls` must be a non-empty list")
            continue
        for j, s in enumerate(stalls):
            sw = f"{tw} stall #{j + 1}"
            if not isinstance(s, dict):
                errors.append(f"{sw}: must be a mapping")
                continue
            check_keys(sw, s, STALL_KEYS | (STALL_EXTRA & s.keys()), errors)
            if not is_slug(s.get("id")):
                errors.append(f"{sw}: id {s.get('id')!r} is not a lowercase slug")
            elif s["id"] == NO_ECHO:
                errors.append(f"{sw}: a stall can't be called {NO_ECHO} (it is how a game says it echoes nothing)")
            for key in ("name", "skill", "job", "decision", *(STALL_EXTRA & s.keys())):
                if not is_text(s.get(key)):
                    errors.append(f"{sw}: `{key}` must be a non-empty one-line string")
    sound = len(errors) == before
    if sound:
        check_roads(where, data.get("roads"), [t["id"] for t in towns], errors)
    return sound


def check_roads(where: str, roads: object, towns: list, errors: list[str]) -> None:
    if not isinstance(roads, list) or not roads:
        errors.append(f"{where}: `roads` must be a non-empty list")
        return
    ways: set[tuple[str, str]] = set()
    for i, r in enumerate(roads):
        rw = f"{where}: road #{i + 1}"
        if not isinstance(r, dict):
            errors.append(f"{rw}: must be a mapping")
            continue
        check_keys(rw, r, ROAD_KEYS, errors)
        a, b = r.get("from"), r.get("to")
        for end in (a, b):
            if end not in towns:
                errors.append(f"{rw}: {end!r} is no town of this world")
                return
        if a == b:
            errors.append(f"{rw}: goes nowhere")
        if (a, b) in ways or (b, a) in ways:
            errors.append(f"{rw}: {a} and {b} have a road already")
        ways.add((a, b))
    reached = {t for t in towns if not any(b == t for _, b in ways)}
    while more := {b for a, b in ways if a in reached} - reached:
        reached |= more
    for t in towns:
        if len(towns) > 1 and not any(t in way for way in ways):
            errors.append(f"{where}: {t} is on no road")
        elif t not in reached:
            errors.append(f"{where}: no road comes to {t} from a town that is open at the start")


def check_games(where: str, games: object, errors: list[str]) -> None:
    if not isinstance(games, list) or not games:
        errors.append(f"{where}: `games` must be a non-empty list, or left out")
        return
    for i, g in enumerate(games):
        gw = f"{where} game #{i + 1}"
        if not isinstance(g, dict):
            errors.append(f"{gw}: must be a mapping")
            continue
        quiet = g.get("kind") in QUIET_KINDS
        extra = {"dare"} & g.keys() if g.get("kind") == DARE_KIND else set()
        check_keys(gw, g, (GAME_KEYS - {"opening"} if quiet else GAME_KEYS) | extra, errors)
        if not is_slug(g.get("id")):
            errors.append(f"{gw}: id {g.get('id')!r} is not a lowercase slug")
        if not is_text(g.get("name")):
            errors.append(f"{gw}: `name` must be a non-empty one-line string")
        opening = g.get("opening")
        if quiet:
            pass  # an opening line on one is an unknown key
        elif not is_text(opening):
            errors.append(f"{gw}: `opening` must be a non-empty one-line string")
        elif len(opening.split()) > OPENING_WORDS or opening[-1] in ".!?":
            errors.append(f"{gw}: `opening` must be {OPENING_WORDS} words at most, with no mark at its end")
        if extra and not is_text(g["dare"]):
            errors.append(f"{gw}: `dare` must be a non-empty one-line string, or left out")
        elif extra and len(g["dare"].split()) > DARE_WORDS:
            errors.append(f"{gw}: `dare` must be {DARE_WORDS} words at most")
        if g.get("kind") not in GAME_KINDS:
            errors.append(f"{gw}: kind {g.get('kind')!r} is not one of {', '.join(GAME_KINDS)}")
        if not is_slug(g.get("echoes")):
            errors.append(f"{gw}: `echoes` must be a stall id or {NO_ECHO}")


def read_yaml(path: Path, errors: list[str]) -> object:
    """What the file says, or None where it can't be read (`errors` says why)."""
    try:
        data = yaml.load(path.read_text(encoding="utf-8"), Loader=UniqueKeyLoader)
    except UnicodeDecodeError:
        errors.append(f"{path.name}: not UTF-8 text")
    except RecursionError:
        errors.append(f"{path.name}: nested too deeply to read")
    except yaml.YAMLError as e:
        errors.append(f"{path.name}: {e}".replace("\n", " "))
    else:
        return {} if data is None else data
    return None


def load_names(worlds_dir: Path, known: list[int], errors: list[str]) -> dict[int, dict]:
    """Each world's name and line, from worlds.yaml."""
    path = worlds_dir / NAMES
    if not path.exists():
        errors.append(f"{NAMES}: missing")
        return {}
    data = read_yaml(path, errors)
    if data is None:
        return {}
    if not isinstance(data, list):
        errors.append(f"{NAMES}: must be a list of worlds")
        return {}
    names: dict[int, dict] = {}
    for i, w in enumerate(data):
        where = f"{NAMES}: world #{i + 1}"
        if not isinstance(w, dict):
            errors.append(f"{where}: must be a mapping")
            continue
        check_keys(where, w, NAME_KEYS, errors)
        for key in ("name", "about"):
            if not is_text(w.get(key)):
                errors.append(f"{where}: `{key}` must be a non-empty one-line string")
        n = w.get("world")
        if not isinstance(n, int) or isinstance(n, bool) or n not in known:
            errors.append(f"{where}: no such world in the curriculum")
        elif n in names:
            errors.append(f"{where}: world {n} is listed twice")
        else:
            if any(same_name(w.get("name"), o.get("name")) for o in names.values()):
                errors.append(f"{where}: another world is called {w.get('name')!r}")
            names[n] = w
    for n in known:
        if n not in names:
            errors.append(f"{NAMES}: world {n} is missing")
    return names


def load_maps(worlds_dir: Path, errors: list[str]) -> dict[int, dict]:
    maps: dict[int, dict] = {}
    for path in sorted(worlds_dir.iterdir()):
        if path.is_dir() or path.name in ("README.md", NAMES):
            continue
        m = FILE_RE.fullmatch(path.name)
        if not m:
            errors.append(f"{path.name}: not a world map name (expected world-NN.yaml)")
            continue
        data = read_yaml(path, errors)
        if data is None:
            continue
        world = data.get("world") if isinstance(data, dict) else None
        if not isinstance(world, int) or isinstance(world, bool) or world != int(m.group(1)):
            errors.append(f"{path.name}: `world` must be the integer {int(m.group(1))}")
            continue
        if check_map(path.name, data, errors):
            maps[world] = data
    return maps


def build(worlds_dir: Path = WORLDS, curriculum_path: Path = CURRICULUM) -> tuple[dict, list[str]]:
    curriculum = json.loads(curriculum_path.read_text())
    nodes = {n["id"]: n for n in curriculum["nodes"]}
    errors: list[str] = []
    maps = load_maps(worlds_dir, errors)

    known = [w["world"] for w in curriculum["worlds"]]
    names = load_names(worlds_dir, known, errors)
    for n in maps:
        if n not in known:
            errors.append(f"world-{n:02d}.yaml: no such world in the curriculum")

    worlds_out = []
    for w in curriculum["worlds"]:
        n = w["world"]
        skills = [x for x in curriculum["nodes"] if x["world"] == n]
        entry: dict = {
            "world": n,
            "name": names.get(n, {}).get("name", ""),
            "about": names.get(n, {}).get("about", ""),
            "grade_name": w["name"],
            "tier": w["tier"],
            "skills": [
                {"id": s["id"], "title": s["title"], "domain": s["domain_name"], "needs": s.get("prerequisites", [])}
                for s in skills
            ],
            "map": None,
        }
        if n in maps:
            entry["map"] = build_map(n, entry["name"], maps[n], nodes, {s["id"] for s in skills}, errors)
        worlds_out.append(entry)

    return {"source": "tools/worlds.py", "worlds": worlds_out}, errors


def build_map(n: int, name: str, data: dict, nodes: dict, world_skills: set[str], errors: list[str]) -> dict:
    where = f"world-{n:02d}.yaml"
    towns = data["towns"]

    for i, t in enumerate(towns):
        if same_name(t["name"], name):
            errors.append(f"{where}: town {t['id']} has its world's name")
        if any(same_name(t["name"], o["name"]) for o in towns[:i]):
            errors.append(f"{where}: two towns are called {t['name']!r}")

    town_ids: set[str] = set()
    town_of: dict[str, str] = {}
    stall_of_skill: dict[str, str] = {}
    for t in towns:
        tid = t["id"]
        if tid in town_ids:
            errors.append(f"{where}: duplicate town id {tid}")
        town_ids.add(tid)
        for s in t["stalls"]:
            sid, skill = s["id"], s["skill"]
            if sid in town_of:
                errors.append(f"{where}: duplicate stall id {sid}")
            town_of[sid] = tid
            if "after" in s and s["after"] not in {o["id"] for o in t["stalls"] if o is not s and "after" not in o}:
                errors.append(f"{where}: stall {sid}: after names no stall of its town that is open from the start")
            if skill not in nodes:
                errors.append(f"{where}: stall {sid}: unknown skill {skill}")
            elif skill not in world_skills:
                errors.append(f"{where}: stall {sid}: skill {skill} is not in world {n}")
            elif "shares" in s:
                if s["shares"] not in {o["id"] for o in t["stalls"] if o is not s and o["skill"] == skill and "shares" not in o}:
                    errors.append(f"{where}: stall {sid}: shares names no stall of its town with the same skill")
            elif skill in stall_of_skill:
                errors.append(f"{where}: skill {skill} is two stalls ({stall_of_skill[skill]}, {sid})")
            else:
                stall_of_skill[skill] = sid
    for skill in sorted(world_skills - set(stall_of_skill)):
        errors.append(f"{where}: skill {skill} has no stall")

    out_towns = []
    links: dict[tuple[str, str], list[dict]] = {}
    for t in towns:
        out_stalls = []
        for s in t["stalls"]:
            node = nodes.get(s["skill"], {})
            prereqs = node.get("prerequisites", [])
            needs = [stall_of_skill[p] for p in prereqs if p in stall_of_skill]
            earlier = [p for p in prereqs if p not in world_skills]
            # Whoever needs the skill needs the first of its two stalls, so a second one leads nowhere.
            leads = [] if "shares" in s else [stall_of_skill[d] for d in node.get("dependents", []) if d in stall_of_skill]
            for need in needs:
                if town_of[need] != t["id"]:
                    links.setdefault((town_of[need], t["id"]), []).append(
                        {"from_stall": need, "to_stall": s["id"]}
                    )
            out_stalls.append(
                {
                    "id": s["id"],
                    "name": s["name"],
                    "skill": s["skill"],
                    "skill_title": node.get("title", ""),
                    "job": s["job"],
                    "decision": s["decision"],
                    **{key: s[key] for key in ("shares", "after") if key in s},
                    "needs": needs,
                    "leads_to": leads,
                    "earlier_needs": earlier,
                    "open_on_arrival": not needs,
                }
            )
        games = t.get("games", [])
        town_stalls = {s["id"] for s in t["stalls"]}
        seen: set[str] = set()
        for g in games:
            if g["id"] in seen:
                errors.append(f"{where}: town {t['id']}: duplicate game id {g['id']}")
            seen.add(g["id"])
            if g["echoes"] != NO_ECHO and g["echoes"] not in town_stalls:
                errors.append(f"{where}: game {g['id']}: echoes {g['echoes']}, not a stall of {t['id']}")
        out_towns.append(
            {
                "id": t["id"],
                "name": t["name"],
                "subject": t["subject"],
                "blurb": t["blurb"],
                "opens_after": t.get("opens_after", OPENS_AFTER),
                "stalls": out_stalls,
                "games": [
                    {
                        "id": g["id"],
                        "name": g["name"],
                        "kind": g["kind"],
                        "opening": g.get("opening"),
                        "dare": g.get("dare"),
                        "echoes": None if g["echoes"] == NO_ECHO else g["echoes"],
                    }
                    for g in games
                ],
            }
        )
    return {
        "towns": out_towns,
        "roads": [
            {"from_town": r.get("from"), "to_town": r.get("to")}
            for r in (data.get("roads") if isinstance(data.get("roads"), list) else [])
            if isinstance(r, dict)  # what isn't sound has been said
        ],
        "links": [{"from_town": a, "to_town": b, "via": via} for (a, b), via in sorted(links.items())],
    }


def render(out: dict) -> str:
    return json.dumps(out, indent=1, ensure_ascii=False) + "\n"


def main() -> None:
    check = "--check" in sys.argv[1:]
    out, errors = build()
    if errors:
        print("worlds.py: FAILED")
        for e in errors:
            print(f"  - {e}")
        sys.exit(1)
    text = render(out)
    if check:
        if not OUT.exists() or OUT.read_text() != text:
            print(f"worlds.py: FAILED\n  - {OUT.relative_to(ROOT)} is stale; run python3 tools/worlds.py and commit it")
            sys.exit(1)
    else:
        OUT.parent.mkdir(parents=True, exist_ok=True)
        OUT.write_text(text)
    for w in out["worlds"]:
        if w["map"]:
            m = w["map"]
            stalls = [s for t in m["towns"] for s in t["stalls"]]
            opens = sum(s["open_on_arrival"] for s in stalls)
            print(
                f"worlds.py: world {w['world']} ({w['name']}): {len(m['towns'])} towns, "
                f"{len(stalls)} stalls, {opens} open on arrival, {len(m['roads'])} roads, "
                f"{sum(len(t['games']) for t in m['towns'])} town games"
            )
    print(f"worlds.py: OK ({len(out['worlds'])} worlds{'' if check else ', wrote ' + str(OUT.relative_to(ROOT))})")


if __name__ == "__main__":
    main()
