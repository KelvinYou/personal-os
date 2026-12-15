from pathlib import Path
import subprocess
import tempfile
import unittest

from scripts.sculta_build import SCULTA_NPM, build, find_sculta, sculta_command


class FindSculta(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(); self.addCleanup(self.temp.cleanup)
        self.home = Path(self.temp.name)

    def test_env_override_wins(self):
        binary = self.home / 'sculta'; binary.write_text('')
        self.assertEqual(find_sculta({'SCENE_SCULTA': str(binary)}, lambda _: '/usr/bin/sculta'), [str(binary)])

    def test_env_override_must_exist(self):
        with self.assertRaises(FileNotFoundError):
            find_sculta({'SCENE_SCULTA': str(self.home / 'missing')}, lambda _: None)

    def test_native_binary_before_npx(self):
        self.assertEqual(find_sculta({}, lambda name: f'/bin/{name}'), ['/bin/sculta'])

    def test_falls_back_to_pinned_npm_package(self):
        found = find_sculta({}, lambda name: '/bin/npx' if name == 'npx' else None)
        self.assertEqual(found, ['npx', '--yes', SCULTA_NPM])

    def test_nothing_available(self):
        with self.assertRaises(FileNotFoundError):
            find_sculta({}, lambda _: None)


class Build(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(); self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.script = self.root / 'scene.sculta'; self.script.write_text('')
        self.out = self.root / 'out' / 'scene.glb'
        self.calls = []

    def runner(self, writes=True, codes=(0, 0)):
        codes = list(codes)
        def run(command):
            self.calls.append(command)
            if command[0] == 'sculta' and writes:
                self.out.write_bytes(b'glTF')
            return subprocess.CompletedProcess(command, codes.pop(0))
        return run

    def test_command_is_strict_and_exports_every_part(self):
        command = sculta_command(['sculta'], 'scene.sculta', 'out.glb', render='out.png')
        self.assertEqual(command[:2], ['sculta', 'eval'])
        self.assertIn('--strict', command); self.assertIn('--scene', command)
        self.assertEqual(command[command.index('--out') + 1], 'out.glb')
        self.assertEqual(command[command.index('--render') + 1], 'out.png')
        self.assertEqual(command[-1], 'scene.sculta')

    def test_builds_then_validates_glb(self):
        self.assertEqual(build(self.script, self.out, run=self.runner(), sculta=['sculta']), 0)
        self.assertEqual(len(self.calls), 2)
        self.assertIn('validate', self.calls[1])

    def test_validation_failure_fails_build(self):
        self.assertEqual(build(self.script, self.out, run=self.runner(codes=(0, 1)), sculta=['sculta']), 1)

    def test_missing_output_fails_even_when_sculta_exits_zero(self):
        self.out.parent.mkdir(parents=True); self.out.write_bytes(b'stale')
        code = build(self.script, self.out, run=self.runner(writes=False), sculta=['sculta'])
        self.assertEqual(code, 1)
        self.assertEqual(len(self.calls), 1)

    def test_sculta_failure_skips_validation(self):
        code = build(self.script, self.out, run=self.runner(codes=(3,)), sculta=['sculta'])
        self.assertEqual(code, 1)
        self.assertEqual(len(self.calls), 1)


if __name__ == '__main__':
    unittest.main()
