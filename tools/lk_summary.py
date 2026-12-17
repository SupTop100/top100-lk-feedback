# -*- coding: utf-8 -*-
"""Сводка отзывов о новом кабинете: python3 tools/lk_summary.py [--file ответы.json] [--since "2026-12-18 00:00"]

Без --file читает ответы с сервера бота-помощника (GET /survey/results?s=lk-1). Ключ берёт из
~/.config/top100/helper_bot.env (ADMIN_KEY) и никуда его не печатает. Формулировки — из questions.js,
названия видео — из config.js. Эксперты = ссылка из канала (channel) и без метки (direct), коллеги (team) — отдельно.
--since — только отзывы с этой даты (МСК), например за день после нового видео.
"""
import argparse
import json
import os
import re
import sys
import urllib.request
from collections import Counter

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = "https://suptop100-top100-helper-bot-01f4.twc1.net/survey/results"


def load_questions():
    s = open(os.path.join(HERE, "questions.js"), encoding="utf-8").read()
    return json.loads(s[s.index("{"): s.rindex("}") + 1])


def load_videos():
    s = open(os.path.join(HERE, "config.js"), encoding="utf-8").read()
    m = re.search(r"videos:\s*\{(.*)\}\s*\};", s, re.S)
    if not m:
        return {}
    return dict(re.findall(r"['\"]?([a-z0-9-]+)['\"]?\s*:\s*\{\s*title:\s*'([^']*)'", m.group(1)))


def fetch(survey):
    key = ""
    for line in open(os.path.expanduser("~/.config/top100/helper_bot.env"), encoding="utf-8"):
        if line.strip().startswith("ADMIN_KEY="):
            key = line.split("=", 1)[1].strip().strip("'\"")
    if not key:
        sys.exit("нет ADMIN_KEY в ~/.config/top100/helper_bot.env")
    req = urllib.request.Request(f"{URL}?key={key}&s={survey}", headers={"User-Agent": "top100-survey-summary"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def tag(r, videos):
    v = r["a"].get("video")
    parts = [r["at"][8:10] + "." + r["at"][5:7] + " " + r["at"][11:16]]
    parts.append(videos.get(v, v) if v else "без видео")
    if r["a"].get("repeat_n"):
        parts.append(f"повторный, {r['a']['repeat_n'] + 1}-й")
    return ", ".join(parts)


def summarize(S, rows, title, videos):
    out = [f"## {title} — отзывов: {len(rows)}", ""]
    if not rows:
        return out + ["Отзывов нет.", ""]
    first = sum(1 for r in rows if not r["a"].get("repeat_n"))
    by_video = Counter(videos.get(r["a"].get("video"), r["a"].get("video") or "без видео") for r in rows)
    out.append(f"Первых отзывов с устройства: {first}, повторных: {len(rows) - first}. "
               "По видео: " + ", ".join(f"{k} — {v}" for k, v in by_video.most_common()))
    out.append("")
    for b in S["blocks"]:
        out.append(f"### {b['title']}")
        for q in b["q"]:
            got = [r for r in rows if q["id"] in r["a"]]
            vals = [r["a"][q["id"]] for r in got]
            out.append(f"**{q['text']}** — ответили {len(vals)}")
            if q["type"] in ("scale", "nps"):
                nums = [v for v in vals if isinstance(v, int)]
                na = sum(1 for v in vals if v == "na")
                lo, hi = (1, 5) if q["type"] == "scale" else (0, 10)
                c = Counter(nums)
                if nums:
                    avg = sum(nums) / len(nums)
                    dist = " · ".join(f"{i}: {c[i]}" for i in range(lo, hi + 1) if c[i])
                    out.append(f"- среднее {avg:.1f} из {hi}, оценок: {len(nums)}; {dist}")
                    firsts = [r["a"][q["id"]] for r in got if isinstance(r["a"][q["id"]], int) and not r["a"].get("repeat_n")]
                    if firsts and len(firsts) != len(nums):
                        out.append(f"- только первые отзывы: среднее {sum(firsts) / len(firsts):.1f}, оценок: {len(firsts)}")
                if na:
                    out.append(f"- «{q.get('na', 'нет ответа')}»: {na}")
            elif q["type"] in ("single", "multi"):
                c = Counter()
                for v in vals:
                    for x in (v if isinstance(v, list) else [v]):
                        c[x] += 1
                order = q["options"] + [x for x in (q.get("none"), q.get("other")) if x]
                for o in order + [x for x in c if x not in order]:
                    if c[o]:
                        out.append(f"- {o}: {c[o]} из {len(vals)}")
            elif q["type"] == "text":
                for r in got:
                    score = r["a"].get("lk_score")
                    out.append(f"- «{r['a'][q['id']]}» ({tag(r, videos)}{f', оценка {score}' if isinstance(score, int) else ''})")
            out.append("")
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--file")
    ap.add_argument("--since", default="")
    args = ap.parse_args()
    S, videos = load_questions(), load_videos()
    data = json.load(open(args.file, encoding="utf-8")) if args.file else fetch(S["id"])
    rows = [r for r in data["answers"] if r["at"] >= args.since]
    experts = [r for r in rows if r["src"] in ("channel", "direct")]
    team = [r for r in rows if r["src"] == "team"]
    src = Counter(r["src"] for r in rows)
    lines = [f"# Отзывы «{S['title']}»" + (f" с {args.since} МСК" if args.since else " — все"), "",
             f"Всего отзывов: {len(rows)} (из канала {src['channel']}, без метки {src['direct']}, коллеги {src['team']})", ""]
    lines += summarize(S, experts, "Эксперты (канал и без метки)", videos)
    lines += summarize(S, team, "Коллеги (проверка, не итоги)", videos)
    print("\n".join(lines))


if __name__ == "__main__":
    main()
