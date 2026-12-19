import argparse
import re
import sys
from pathlib import Path


NUMBER = r"(?:0|[1-9][0-9]*)"
VERSION = rf"{NUMBER}\.{NUMBER}\.{NUMBER}"
VERSION_HEADING = re.compile(rf"## \[({VERSION})\](?: - [0-9]{{4}}-[0-9]{{2}}-[0-9]{{2}})?[ \t]*")
HEADING = re.compile(r" {0,3}##(?:[ \t]|$)")
FENCE = re.compile(r" {0,3}(`{3,}|~{3,})(.*)")


def release_notes(lines, requested_version):
    headings = []
    fence = ""
    for index, line in enumerate(lines):
        marker = FENCE.fullmatch(line)
        if fence:
            if marker and marker[1].startswith(fence) and not marker[2].strip():
                fence = ""
            continue
        if marker:
            fence = marker[1]
            continue
        if HEADING.match(line):
            headings.append(index)

    releases = {}
    for start, end in zip(headings, headings[1:] + [len(lines)]):
        match = VERSION_HEADING.fullmatch(lines[start].lstrip(" "))
        if not match:
            continue
        version = match[1]
        if version in releases:
            raise ValueError(f"Duplicate changelog version {version}.")
        releases[version] = lines[start + 1 : end]

    version = requested_version or next(iter(releases), None)
    if version not in releases:
        raise ValueError(f"Changelog section for {version or 'a release'} is missing.")

    notes = releases[version]
    if not any(line.strip() for line in notes):
        raise ValueError(f"Changelog section for {version} is empty.")

    return version, "\n".join(notes).strip("\n") + "\n"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("notes", type=Path)
    parser.add_argument("--version")
    args = parser.parse_args()
    try:
        version, notes = release_notes(sys.stdin.read().splitlines(), args.version)
        args.notes.write_text(notes, encoding="utf-8")
    except ValueError as error:
        parser.exit(1, f"{error}\n")
    print(version)


if __name__ == "__main__":
    main()
