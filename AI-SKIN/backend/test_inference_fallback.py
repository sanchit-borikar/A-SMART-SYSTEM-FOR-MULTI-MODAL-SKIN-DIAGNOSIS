import unittest

import inference


class DummyInferenceFallbackTests(unittest.TestCase):
    def test_fallback_returns_a_label_and_bounded_placeholder_confidence(self):
        label, confidence = inference.generate_dummy_prediction({})

        self.assertIsInstance(label, str)
        self.assertTrue(label)
        self.assertIsInstance(confidence, float)
        self.assertGreaterEqual(confidence, 0.65)
        self.assertLessEqual(confidence, 0.95)


if __name__ == "__main__":
    unittest.main()
