from pathlib import Path
import subprocess
import tempfile
import unittest

from scripts.blender_build import APP_BINARY, blender_command, build, find_blender


class FindBlender(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(); self.addCleanup(self.temp.cleanup)
        self.home = Path(self.temp.name)

    def test_env_override_wins(self):
        binary = self.home / 'blender'; binary.write_text('')
        found = find_blender({'SCENE_BLENDER': str(binary)}, self.home, lambda _: '/usr/bin/blender')
        self.assertEqual(found, binary)

    def test_env_override_must_exist(self):
        with self.assertRaises(FileNotFoundError):
            find_blender({'SCENE_BLENDER': str(self.home / 'missing')}, self.home, lambda _: None)

    def test_falls_back_to_user_applications(self):
        binary = self.home / 'Applications' / APP_BINARY
        binary.parent.mkdir(parents=True); binary.write_text('')
        found = find_blender({}, self.home, lambda _: None, system=self.home / 'no-system-apps')
        self.assertEqual(found, binary)

    def test_system_applications_before_user_applications(self):
        system, user = self.home / 'sys', self.home / 'Applications'
        for base in (system, user):
            (base / APP_BINARY).parent.mkdir(parents=True); (base / APP_BINARY).write_text('')
        self.assertEqual(find_blender({}, self.home, lambda _: None, system=system), system / APP_BINARY)


class Build(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(); self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.script = self.root / 'scene.py'; self.script.write_text('')
        self.out = self.root / 'out' / 'scene.glb'
        self.calls = []

    def runner(self, writes=True, codes=(0, 0)):
        codes = list(codes)
        def run(command):
            self.calls.append(command)
            if command[0] == 'blender' and writes:
                self.out.write_bytes(b'glTF')
            return subprocess.CompletedProcess(command, codes.pop(0))
        return run

    def test_command_is_reproducible_and_fails_on_python_errors(self):
        command = blender_command('blender', 'scene.py', 'out.glb')
        self.assertIn('--factory-startup', command)
        self.assertEqual(command[command.index('--python-exit-code') + 1], '1')
        self.assertEqual(command[-2:], ['--', 'out.glb'])

    def test_builds_then_validates_glb(self):
        self.assertEqual(build(self.script, self.out, run=self.runner(), blender='blender'), 0)
        self.assertEqual(len(self.calls), 2)
        self.assertIn('validate', self.calls[1])

    def test_validation_failure_fails_build(self):
        code = build(self.script, self.out, run=self.runner(codes=(0, 1)), blender='blender')
        self.assertEqual(code, 1)

    def test_missing_output_fails_even_when_blender_exits_zero(self):
        self.out.parent.mkdir(parents=True); self.out.write_bytes(b'stale')
        code = build(self.script, self.out, run=self.runner(writes=False), blender='blender')
        self.assertEqual(code, 1)
        self.assertEqual(len(self.calls), 1)

    def test_blender_failure_skips_validation(self):
        code = build(self.script, self.out, run=self.runner(codes=(1,)), blender='blender')
        self.assertEqual(code, 1)
        self.assertEqual(len(self.calls), 1)


if __name__ == '__main__':
    unittest.main()
