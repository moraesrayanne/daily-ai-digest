#!/usr/bin/env python3
"""AI Code Review using Gemini — posts inline comments on PRs via GitHub REST API."""

import os
import sys
import json
import re
import time
import random
import requests
from google import genai


def get_pr_files(token, repo, pr_number):
    headers = {
        'Authorization': f'Bearer {token}',
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
    }
    resp = requests.get(
        f'https://api.github.com/repos/{repo}/pulls/{pr_number}/files',
        headers=headers,
    )
    resp.raise_for_status()
    return resp.json()



def build_annotated_diff(files):
    """
    Build a single diff string where each added line is prefixed with [LN]
    so Gemini can reference exact line numbers.
    Returns (diff_text, {filename: set_of_changed_line_numbers}).

    Changed lines are collected during the same pass that produces the
    annotations, so both are guaranteed to be consistent.
    """
    parts = []
    file_changed_lines = {}

    for f in files:
        filename = f['filename']
        patch = f.get('patch', '')
        if not patch:
            continue

        annotated = [f'--- a/{filename}', f'+++ b/{filename}']
        changed = set()
        new_line = 0

        for line in patch.split('\n'):
            hunk = re.match(r'^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@', line)
            if hunk:
                new_line = int(hunk.group(1))
                annotated.append(line)
                continue
            if line.startswith(('+++', '---')):
                continue
            if line.startswith('+'):
                annotated.append(f'+[L{new_line}]{line[1:]}')
                changed.add(new_line)
                new_line += 1
            elif line.startswith('-'):
                annotated.append(line)
            else:
                annotated.append(line)
                new_line += 1

        file_changed_lines[filename] = changed
        parts.append('\n'.join(annotated))

    return '\n\n'.join(parts), file_changed_lines


_TRANSIENT_CODES = ('503', '429', 'UNAVAILABLE', 'RESOURCE_EXHAUSTED')
_MAX_RETRIES = 4


def analyze_with_gemini(diff_text, client):
    prompt = f"""You are a senior software engineer performing a code review.

Lines added to the codebase are prefixed with `+[LN]` where N is the actual line number in the new file version.

You may only flag issues in these categories:
- **bug**: a logic error that provably produces wrong output for a specific, describable input — NOT "might fail", "could cause", "potentially incorrect"
- **security**: an exploitable vulnerability present in the code as written (injection, hardcoded secret, data exposure) — NOT a hypothetical future risk
- **performance**: a measurable bottleneck (O(n²) loop over large data, N+1 query) — NOT a premature optimization
- **standards**: an anti-pattern that will cause a real operational problem — NOT a style preference or missing nice-to-have

Before flagging a bug, mentally run the code:
- Identify the exact input that triggers the wrong behavior
- Trace the execution path to the incorrect output
- If you cannot do this concretely, it is NOT a bug — do not flag it

Rules:
- Return ONLY a valid JSON array — no markdown, no prose outside the JSON
- Maximum 3 items — if uncertain between findings, pick the most confident one and drop the rest
- Only reference lines that appear as `+[LN]` in the diff
- Returning [] is the correct and expected response for clean or low-risk diffs
- NEVER flag: "might", "could", "potentially", "if X happens", speculative scenarios, missing error verbosity, docstring inaccuracies, style, or things that are arguably intentional design

Required JSON format:
[
  {{
    "file": "relative/path/to/file.ext",
    "line": <integer from the [LN] annotation>,
    "category": "bug|security|performance|standards",
    "comment": "<one sentence: what is wrong, what input triggers it, what goes wrong>"
  }}
]

Diff to review:
{diff_text}"""

    for attempt in range(_MAX_RETRIES):
        try:
            response = client.models.generate_content(
                model='gemini-2.5-flash-lite',
                contents=prompt,
            )
            return response.text
        except Exception as exc:
            error_str = str(exc)
            is_transient = any(code in error_str for code in _TRANSIENT_CODES)

            if not is_transient or attempt == _MAX_RETRIES - 1:
                raise

            # Exponential backoff: 5s, 10s, 20s, 40s + random jitter up to 2s
            wait = (2 ** attempt) * 5 + random.uniform(0, 2)
            print(
                f'Gemini transient error (attempt {attempt + 1}/{_MAX_RETRIES}), '
                f'retrying in {wait:.1f}s...\n  {error_str[:120]}'
            )
            time.sleep(wait)


def parse_gemini_response(raw):
    text = re.sub(r'^```(?:json)?\s*\n?', '', raw.strip())
    text = re.sub(r'\n?```$', '', text).strip()

    if not text or text == '[]':
        return []

    data = json.loads(text)
    if not isinstance(data, list):
        return []

    return [
        item for item in data
        if all(k in item for k in ('file', 'line', 'category', 'comment'))
    ][:5]


def post_review(token, repo, pr_number, head_sha, suggestions, file_changed_lines):
    emoji_map = {'bug': '🐛', 'security': '🔒', 'performance': '⚡', 'standards': '📐'}

    comments = []
    for s in suggestions:
        file = s['file']
        line = int(s['line'])

        if line not in file_changed_lines.get(file, set()):
            print(f'  Skipping {file}:{line} — line not in diff')
            continue

        cat = s.get('category', 'review')
        body = f"{emoji_map.get(cat, '💡')} **[{cat.upper()}]** {s['comment']}"
        comments.append({'path': file, 'line': line, 'side': 'RIGHT', 'body': body})

    if not comments:
        print('No valid inline comments to post.')
        return

    headers = {
        'Authorization': f'Bearer {token}',
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
    }
    payload = {
        'commit_id': head_sha,
        'body': (
            '🤖 **Gemini AI Code Review**\n\n'
            'Automated review focusing on bugs, security, performance, and standards.'
        ),
        'event': 'COMMENT',
        'comments': comments,
    }

    resp = requests.post(
        f'https://api.github.com/repos/{repo}/pulls/{pr_number}/reviews',
        headers=headers,
        json=payload,
    )

    if resp.status_code not in (200, 201):
        print(f'GitHub API error {resp.status_code}: {resp.text}', file=sys.stderr)
        resp.raise_for_status()

    print(f'Posted {len(comments)} inline comment(s).')


def main():
    token = os.environ['GITHUB_TOKEN']
    api_key = os.environ['GEMINI_API_KEY']
    repo = os.environ['GITHUB_REPOSITORY']
    pr_number = int(os.environ['PR_NUMBER'])
    head_sha = os.environ['HEAD_SHA']

    print(f'Starting AI code review for PR #{pr_number} ({repo})...')

    files = get_pr_files(token, repo, pr_number)
    print(f'Found {len(files)} changed file(s).')

    diff_text, file_changed_lines = build_annotated_diff(files)

    if not diff_text.strip():
        print('No reviewable diff (binary files only?). Skipping.')
        return

    if len(diff_text) > 28_000:
        diff_text = diff_text[:28_000] + '\n\n[... diff truncated ...]'
        print('Diff truncated to fit model context window.')

    client = genai.Client(api_key=api_key)

    print('Sending diff to Gemini...')
    raw = analyze_with_gemini(diff_text, client)
    preview = raw[:400] + '...' if len(raw) > 400 else raw
    print(f'Gemini response preview:\n{preview}')

    suggestions = parse_gemini_response(raw)
    print(f'Parsed {len(suggestions)} suggestion(s).')

    if not suggestions:
        print('No issues found. Review complete.')
        return

    post_review(token, repo, pr_number, head_sha, suggestions, file_changed_lines)
    print('Review complete.')


if __name__ == '__main__':
    try:
        main()
    except Exception as exc:
        print(f'Fatal error: {exc}', file=sys.stderr)
        sys.exit(1)
