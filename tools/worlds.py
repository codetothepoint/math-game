#!/usr/bin/env python3
"""Validate the world town maps and build the harness's world data.

Usage:
    python3 tools/worlds.py            # validate + write specs/worlds/generated/worlds.json
    python3 tools/worlds.py --check    # validate, and fail if the generated file is stale (CI)

Reads  specs/curriculum/generated/curriculum.json and specs/worlds/world-NN.yaml.
Spec:  specs/towns-and-stalls.md §2-§3 (structure), §6 (the data file).

Checks, for every world that has a town map:
  * town ids and stall ids are unique (stall ids across the whole world)
  * every stall names a skill that exists in the curriculum and lives in that world
  * every skill of that world is exactly one stall (no skill missing, none twice)
Derives (never hand-written, so the map cannot drift from the skill graph):
  * per stall: `needs` (in-world prerequisite stalls), `leads_to` (in-world dependent stalls),
    `earlier_needs` (prerequisite skills in earlier worlds)
  * `open_on_arrival`: stalls with no in-world prerequisite
  * roads: town A -> town B when a stall in B needs a stall in A, with each stall pair listed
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

SLUG_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
TOWN_KEYS = {"id", "name", "subject", "blurb", "stalls"}
STALL_KEYS = {"id", "name", "skill", "job", "decision"}


def fail(errors: list[str]) -> None:
    print("worlds.py: FAILED")
    for e in errors:
        print(f"  - {e}")
    sys.exit(1)


def build() -> tuple[dict, list[str]]:
    curriculum = json.loads(CURRICULUM.read_text())
    nodes = {n["id"]: n for n in curriculum["nodes"]}
    errors: list[str] = []

    maps: dict[int, dict] = {}
    for path in sorted(WORLDS.glob("world-*.yaml")):
        data = yaml.safe_load(path.read_text())
        world = data.get("world")
        if not isinstance(world, int) or path.stem != f"world-{world:02d}":
            errors.append(f"{path.name}: `world` must be an int matching the file name")
            continue
        maps[world] = data

    worlds_out = []
    for w in curriculum["worlds"]:
        n = w["world"]
        skills = [x for x in curriculum["nodes"] if x["world"] == n]
        entry: dict = {
            "world": n,
            "grade_name": w["name"],
            "tier": w["tier"],
            "skills": [
                {"id": s["id"], "title": s["title"], "domain": s["domain_name"]} for s in skills
            ],
            "map": None,
        }
        if n in maps:
            entry["map"] = build_map(n, maps[n], nodes, {s["id"] for s in skills}, errors)
        worlds_out.append(entry)

    for n in maps:
        if n not in {w["world"] for w in curriculum["worlds"]}:
            errors.append(f"world-{n:02d}.yaml: no such world in the curriculum")

    return {"source": "tools/worlds.py", "worlds": worlds_out}, errors


def build_map(n: int, data: dict, nodes: dict, world_skills: set[str], errors: list[str]) -> dict:
    where = f"world-{n:02d}.yaml"
    for key in ("name", "towns"):
        if key not in data:
            errors.append(f"{where}: missing `{key}`")
    towns = data.get("towns") or []

    town_ids: set[str] = set()
    stall_by_id: dict[str, dict] = {}
    town_of: dict[str, str] = {}
    stall_of_skill: dict[str, str] = {}
    for t in towns:
        extra = set(t) - TOWN_KEYS
        missing = TOWN_KEYS - set(t)
        if extra or missing:
            errors.append(f"{where}: town {t.get('id')}: missing {sorted(missing)} extra {sorted(extra)}")
        tid = t.get("id", "")
        if not SLUG_RE.match(str(tid)):
            errors.append(f"{where}: town id {tid!r} is not a lowercase slug")
        if tid in town_ids:
            errors.append(f"{where}: duplicate town id {tid}")
        town_ids.add(tid)
        if not t.get("stalls"):
            errors.append(f"{where}: town {tid} has no stalls")
        for s in t.get("stalls") or []:
            extra = set(s) - STALL_KEYS
            missing = STALL_KEYS - set(s)
            if extra or missing:
                errors.append(f"{where}: stall {s.get('id')}: missing {sorted(missing)} extra {sorted(extra)}")
            sid = s.get("id", "")
            if not SLUG_RE.match(str(sid)):
                errors.append(f"{where}: stall id {sid!r} is not a lowercase slug")
            if sid in stall_by_id:
                errors.append(f"{where}: duplicate stall id {sid}")
            stall_by_id[sid] = s
            town_of[sid] = tid
            skill = s.get("skill")
            if skill not in nodes:
                errors.append(f"{where}: stall {sid}: unknown skill {skill}")
            elif skill not in world_skills:
                errors.append(f"{where}: stall {sid}: skill {skill} is not in world {n}")
            elif skill in stall_of_skill:
                errors.append(f"{where}: skill {skill} is two stalls ({stall_of_skill[skill]}, {sid})")
            else:
                stall_of_skill[skill] = sid
    for skill in sorted(world_skills - set(stall_of_skill)):
        errors.append(f"{where}: skill {skill} has no stall")

    out_towns = []
    roads: dict[tuple[str, str], list[dict]] = {}
    for t in towns:
        out_stalls = []
        for s in t.get("stalls") or []:
            node = nodes.get(s.get("skill"), {})
            prereqs = node.get("prerequisites", [])
            needs = [stall_of_skill[p] for p in prereqs if p in stall_of_skill]
            earlier = [p for p in prereqs if p not in world_skills]
            leads = [stall_of_skill[d] for d in node.get("dependents", []) if d in stall_of_skill]
            for need in needs:
                if town_of[need] != t["id"]:
                    roads.setdefault((town_of[need], t["id"]), []).append(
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
                    "needs": needs,
                    "leads_to": leads,
                    "earlier_needs": earlier,
                    "open_on_arrival": not needs,
                }
            )
        out_towns.append(
            {
                "id": t["id"],
                "name": t["name"],
                "subject": t["subject"],
                "blurb": t["blurb"],
                "stalls": out_stalls,
            }
        )
    out_roads = [
        {"from_town": a, "to_town": b, "via": via} for (a, b), via in sorted(roads.items())
    ]
    return {"name": data.get("name"), "towns": out_towns, "roads": out_roads}


def main() -> None:
    check = "--check" in sys.argv[1:]
    out, errors = build()
    if errors:
        fail(errors)
    text = json.dumps(out, indent=1, ensure_ascii=False) + "\n"
    if check:
        if not OUT.exists() or OUT.read_text() != text:
            fail([f"{OUT.relative_to(ROOT)} is stale; run python3 tools/worlds.py and commit it"])
    else:
        OUT.parent.mkdir(parents=True, exist_ok=True)
        OUT.write_text(text)
    for w in out["worlds"]:
        if w["map"]:
            m = w["map"]
            stalls = [s for t in m["towns"] for s in t["stalls"]]
            opens = sum(s["open_on_arrival"] for s in stalls)
            print(
                f"worlds.py: world {w['world']} ({m['name']}): {len(m['towns'])} towns, "
                f"{len(stalls)} stalls, {opens} open on arrival, {len(m['roads'])} roads"
            )
    print(f"worlds.py: OK ({len(out['worlds'])} worlds{'' if check else ', wrote ' + str(OUT.relative_to(ROOT))})")


if __name__ == "__main__":
    main()
