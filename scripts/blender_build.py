#!/usr/bin/env python3
"""Run a Blender build script headlessly and validate its glTF output.

Usage: make blender-build SCRIPT=scripts/blender/smoke.py OUT=output/blender/smoke.glb
The build script receives OUT as the last argument after `--` (read `sys.argv[-1]`).
"""
import argparse
import os
import shutil
import subprocess
import sys
from pathlib import Path

GLTF_TRANSFORM = '@gltf-transform/cli@4.5.1'
APP_BINARY = 'Blender.app/Contents/MacOS/Blender'


def find_blender(env=os.environ, home=Path.home(), which=shutil.which, system=Path('/Applications')):
    """SCENE_BLENDER, then `blender` on PATH, then the macOS app bundle."""
    if env.get('SCENE_BLENDER'):
        path = Path(env['SCENE_BLENDER']).expanduser()
        if not path.is_file():
            raise FileNotFoundError(f'SCENE_BLENDER does not exist: {path}')
        return path
    on_path = which('blender')
    if on_path:
        return Path(on_path)
    for base in (system, home / 'Applications'):
        candidate = base / APP_BINARY
        if candidate.is_file():
            return candidate
    raise FileNotFoundError('Blender not found; install it or set SCENE_BLENDER')


def blender_command(blender, script, out):
    # --factory-startup ignores user prefs and add-ons so the build is reproducible.
    return [str(blender), '--background', '--factory-startup', '--python-exit-code', '1',
            '--python', str(script), '--', str(out)]


def validate_command(out):
    return ['npx', '--yes', GLTF_TRANSFORM, 'validate', str(out)]


def build(script, out, validate=True, run=subprocess.run, blender=None):
    script, out = Path(script), Path(out)
    if not script.is_file():
        raise FileNotFoundError(f'build script not found: {script}')
    out.parent.mkdir(parents=True, exist_ok=True)
    if out.exists():
        out.unlink()  # a stale file must not pass as this run's output
    blender = blender or find_blender()
    if run(blender_command(blender, script, out)).returncode != 0:
        return 1
    if not out.is_file():
        print(f'error: {script} finished but did not write {out}', file=sys.stderr)
        return 1
    if validate and out.suffix.lower() in ('.glb', '.gltf'):
        return run(validate_command(out)).returncode
    return 0


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('--script', required=True)
    parser.add_argument('--out', required=True)
    parser.add_argument('--no-validate', action='store_true')
    args = parser.parse_args(argv)
    try:
        return build(args.script, args.out, validate=not args.no_validate)
    except FileNotFoundError as error:
        print(f'error: {error}', file=sys.stderr)
        return 2


if __name__ == '__main__':
    sys.exit(main())
