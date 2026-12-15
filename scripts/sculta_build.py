#!/usr/bin/env python3
"""Evaluate a Sculta-Pipe scene headlessly and validate its glTF output.

Usage: make sculta-build SCRIPT=scripts/sculta/smoke.sculta OUT=output/sculta/smoke.glb
Sculta runs in strict mode: a Boolean that would need to move a tool vertex rolls back and the build fails.
All named parts are exported (`--scene`), so a script may build a scene from several parts.
"""
import argparse
import os
import shutil
import subprocess
import sys
from pathlib import Path

GLTF_TRANSFORM = '@gltf-transform/cli@4.5.1'
SCULTA_NPM = 'sculta-3d@0.4.7'  # fallback when no native `sculta` binary is installed


def find_sculta(env=os.environ, which=shutil.which):
    """SCENE_SCULTA, then `sculta` on PATH, then the pinned npm package via npx."""
    if env.get('SCENE_SCULTA'):
        path = Path(env['SCENE_SCULTA']).expanduser()
        if not path.is_file():
            raise FileNotFoundError(f'SCENE_SCULTA does not exist: {path}')
        return [str(path)]
    on_path = which('sculta')
    if on_path:
        return [on_path]
    if which('npx'):
        return ['npx', '--yes', SCULTA_NPM]
    raise FileNotFoundError('Sculta not found; install it, set SCENE_SCULTA or install Node for npx')


def sculta_command(sculta, script, out, render=None):
    command = [*sculta, 'eval', '--strict', '--scene', '--out', str(out)]
    if render:
        command += ['--render', str(render)]
    return command + [str(script)]


def validate_command(out):
    return ['npx', '--yes', GLTF_TRANSFORM, 'validate', str(out)]


def build(script, out, validate=True, render=None, run=subprocess.run, sculta=None):
    script, out = Path(script), Path(out)
    if not script.is_file():
        raise FileNotFoundError(f'build script not found: {script}')
    out.parent.mkdir(parents=True, exist_ok=True)
    if out.exists():
        out.unlink()  # a stale file must not pass as this run's output
    sculta = sculta or find_sculta()
    if run(sculta_command(sculta, script, out, render)).returncode != 0:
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
    parser.add_argument('--render', help='also write a 4-view PNG preview')
    parser.add_argument('--no-validate', action='store_true')
    args = parser.parse_args(argv)
    try:
        return build(args.script, args.out, validate=not args.no_validate, render=args.render)
    except FileNotFoundError as error:
        print(f'error: {error}', file=sys.stderr)
        return 2


if __name__ == '__main__':
    sys.exit(main())
