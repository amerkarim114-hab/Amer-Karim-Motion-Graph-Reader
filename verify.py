"""Run the same stored fixtures against JavaScript, Python, C++ and Java."""
import argparse
import json
import math
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parent
STEM = 'motion'
JAVA_CLASS = 'Motion'
LANGUAGES = ('js', 'python', 'cpp', 'java')


def run_language(language, incoming, workdir):
    binary = str(Path(workdir) / STEM)
    commands = {
        'js': ['node', 'cli.mjs'],
        'python': [sys.executable, f'{STEM}.py'],
        'cpp': [binary],
        'java': ['java', f'{JAVA_CLASS}.java'],
    }
    result = subprocess.run(commands[language], cwd=ROOT, input=incoming, text=True,
                            capture_output=True, check=True, timeout=60)
    return result.stdout.splitlines()


def verify(languages):
    cases = json.loads((ROOT / 'cases.json').read_text())
    incoming = ''.join(case['input'] + '\n' for case in cases)
    with TemporaryDirectory() as workdir:
        if 'cpp' in languages:
            subprocess.run(['g++', '-std=c++17', '-Wall', '-Wextra', '-Wpedantic', '-Werror',
                            '-O2', f'{STEM}.cpp', '-o', str(Path(workdir) / STEM)],
                           cwd=ROOT, check=True)
        for language in languages:
            rows = run_language(language, incoming, workdir)
            assert len(rows) == len(cases), f'{language}: {len(rows)} lines for {len(cases)} cases'
            for row, case in zip(rows, cases):
                expected = case['expected']
                received = row.split()
                context = f'{language}/{case["name"]}: got {row}; expected {expected}'
                if isinstance(expected, str):
                    assert received == ['ERROR', expected], context
                else:
                    assert received[0] == 'OK', context
                    actual = [float(token) for token in received[1:]]
                    assert len(actual) == len(expected), context
                    assert all(math.isclose(a, b, rel_tol=1e-10, abs_tol=1e-12)
                               for a, b in zip(actual, expected)), context
            print(f'{language} | PASS {len(cases)}/{len(cases)}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--language', choices=LANGUAGES)
    arguments = parser.parse_args()
    verify([arguments.language] if arguments.language else LANGUAGES)
