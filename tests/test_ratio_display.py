"""Isolated browser checks for the scale's exact seven-segment ratio readout."""
from pathlib import Path
import unittest
from playwright.sync_api import sync_playwright


class RatioDisplayTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.runtime = sync_playwright().start()
        cls.browser = cls.runtime.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.runtime.stop()

    def setUp(self):
        self.page = self.browser.new_page()
        self.page.set_content('<div id="display" style="width:180px;height:58px"></div>')
        self.page.add_script_tag(path=str(Path(__file__).resolve().parents[1] / 'docs/ratio-display.js'))

    def tearDown(self):
        self.page.close()

    def render(self, values):
        self.page.evaluate('(v) => RatioDisplay.render(document.querySelector("#display"), ...v)', values)

    def test_exact_ratios_and_zero_states(self):
        cases = [((0, 1, 0, 1), '0:0'), ((0, 5, 3, 7), '0:1'),
                 ((2, 3, 0, 9), '1:0'), ((2, 3, 4, 6), '1:1'),
                 ((3, 2, 9, 4), '2:3'), ((2, 3, 5, 7), '14:15'),
                 ((576, 7, 121, 9), '5184:847')]
        for values, expected in cases:
            with self.subTest(values=values):
                self.render(values)
                display = self.page.locator('#display')
                self.assertEqual(display.get_attribute('data-ratio'), expected)
                self.assertIn(expected.replace(':', ' to '), display.get_attribute('aria-label'))
                self.assertEqual(display.locator('svg').count(), 1)
                self.assertEqual(display.locator('svg').get_attribute('aria-hidden'), 'true')
        self.render((0, 1, 0, 1))
        self.assertIn('Both sides have zero weight', self.page.locator('#display').get_attribute('aria-label'))

    def test_digit_segments_and_long_ratio_fit(self):
        expected = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg',
                    'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg']
        for digit, lit in enumerate(expected):
            self.render((digit, 1, 1, 1))
            first = self.page.locator('#display g').first
            self.assertEqual(first.locator('path').count(), 7)
            self.assertEqual(first.locator('[data-lit="true"]').evaluate_all(
                'paths => paths.map(p => p.dataset.segment).join("")'), lit)
        self.render((123456789, 1, 987654320, 1))
        geometry = self.page.locator('#display').evaluate('''e => {
          const svg = e.querySelector('svg');
          return {fits: svg.getBoundingClientRect().width <= e.clientWidth,
                  visible: svg.getBBox().x + svg.getBBox().width <= svg.viewBox.baseVal.width};
        }''')
        self.assertTrue(geometry['fits'])
        self.assertTrue(geometry['visible'])


if __name__ == '__main__':
    unittest.main()
