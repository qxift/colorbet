import unittest
from unittest.mock import patch
import subprocess
import server


class TranscriptionTests(unittest.TestCase):
    def test_validation(self):
        for text, voice in [("", "ru"), ("a"*601, "ru"), ("hi", "invalid"), (12, "ru")]:
            with self.assertRaises(ValueError):
                server.transcribe(text, voice)

    @patch("server.engine", return_value=None)
    def test_missing_engine(self, _):
        with self.assertRaises(RuntimeError):
            server.transcribe("hi", "en-us")

    @patch("server.engine", return_value="/usr/bin/espeak-ng")
    @patch("server.subprocess.run")
    def test_transcription(self, run, _):
        run.return_value = subprocess.CompletedProcess([], 0, " həˈləʊ\n wɜːld ", "")
        self.assertEqual(server.transcribe("hello world", "en-gb"), "həˈləʊ wɜːld")
        self.assertEqual(run.call_args.kwargs["input"], "hello world")
        self.assertIn("--ipa=1", run.call_args.args[0])
