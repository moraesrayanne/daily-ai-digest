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


def parse_changed_lines(patch):
    """Return set of line numbers (new file) that were added by this patch."""
    changed = set()
    if not patch:
        return changed
    new_line = 0
    for line in patch.split('\n'):
        hunk = re.match(r'^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@', line)
        if hunk:
            new_line = int(hunk.group(1))
            continue
        if line.startswith(('+++', '---')):
            continue
        if line.startswith('+'):
            changed.add(new_line)
            new_line += 1
        elif line.startswith('-'):
            pass
        else:
            new_line += 1
    return changed


def build_annotated_diff(files):
    """
    Build a single diff string where each added line is prefixed with [LN]
    so Gemini can reference exact line numbers.
    Returns (diff_text, {filename: set_of_changed_line_numbers}).
    """
    parts = []
    file_changed_lines = {}

    for f in files:
        filename = f['filename']
        patch = f.get('patch', '')
        if not patch:
            continue

        file_changed_lines[filename] = parse_changed_lines(patch)

        annotated = [f'--- a/{filename}', f'+++ b/{filename}']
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
                new_line += 1
            elif line.startswith('-'):
                annotated.append(line)
            else:
                annotated.append(line)
                new_line += 1

        parts.append('\n'.join(annotated))

    return '\n\n'.join(parts), file_changed_lines


_TRANSIENT_CODES = ('503', '429', 'UNAVAILABLE', 'RESOURCE_EXHAUSTED')
_MAX_RETRIES = 4


def analyze_with_gemini(diff_text, client):
    prompt = f"""You are a senior software engineer performing a code review.

Lines added to the codebase are prefixed with `+[LN]` where N is the actual line number in the new file version.

You may only flag issues in these four categories:
- **bug**: a concrete logic error that will cause incorrect behavior — not a theoretical edge case
- **security**: a clear vulnerability (injection, hardcoded secret, data exposure) — not a hypothetical risk
- **performance**: a measurable problem (O(n²) loop, N+1 query) — not a premature optimization concern
- **standards**: a dangerous anti-pattern that will cause real problems — not a style preference

High bar for inclusion — only flag an issue if ALL of the following are true:
1. You are certain the problem exists in the code as written, not in a possible future scenario
2. The impact is concrete and significant, not speculative
3. You can point to the exact line where the fix must happen
4. A senior engineer would block the PR over this in a real code review

Rules:
- Return ONLY a valid JSON array — no markdown, no prose outside the JSON
- Maximum 3 items total — prefer fewer, higher-confidence findings over a long list
- Only reference lines that appear as `+[LN]` in the diff
- When in doubt, leave it out — returning [] is correct and expected for clean diffs
- Do NOT flag: missing tracebacks, vague "might fail" scenarios, style preferences, or things that are arguably intentional

Required JSON format:
[
  {{
    "file": "relative/path/to/file.ext",
    "line": <integer from the [LN] annotation>,
    "category": "bug|security|performance|standards",
    "comment": "<concise, actionable single sentence describing exactly what is wrong and why>"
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
