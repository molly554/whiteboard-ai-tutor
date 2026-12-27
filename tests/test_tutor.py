"""Dedicated loopback fixtures. Never access a model service or read credentials."""
import asyncio
import contextlib
import http.client
import io
import json
import threading
import unittest
from unittest.mock import patch

import tutor_server as tutor


def example():
    return dict(actionId='a-1', attemptId='t-1', lesson='water', lang='zh', step=1,
                marks=[dict(id='m1', kind='stroke', color='#b44935', points=[[355, 405], [1160, 270]])],
                action=None, target='vapor', question='Check this line',
                visible=['Vapor to droplets', 'Evaporation', 'Condensation'],
                allowedTargets=['vapor', 'evaporation', 'condensation'])


class LoopbackTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = tutor.TutorServer(0, 'mock')
        cls.origin = f'http://127.0.0.1:{cls.server.server_port}'
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join()

    def request(self, path='/tutor/check', data=None, headers=None):
        conn = http.client.HTTPConnection('127.0.0.1', self.server.server_port, timeout=3)
        try:
            hdr = {'Origin': self.origin, 'Content-Type': 'application/json', 'X-WB-Confirmed': '1'}
            hdr.update(headers or {})
            conn.request('GET' if data is None else 'POST', path,
                         body=None if data is None else json.dumps(data).encode(), headers=hdr)
            response = conn.getresponse()
            self.assertIsNone(response.getheader('Access-Control-Allow-Origin'))
            return response.status, response.read()
        finally:
            conn.close()

    def test_static_allowlist_and_origin(self):
        for path in ('/player/lab/', '/player/tutor/adapter.js', '/scenarios/drawing/lessons.mjs'):
            self.assertEqual(self.request(path)[0], 200)
        for path in ('/.git/config', '/.env', '/.tmp/personal.txt', '/bench/config.py',
                     '/player/lab/../../.env', '/player/lab/%2e%2e/secret.js', '/private.txt', '/'):
            self.assertEqual(self.request(path)[0], 404, path)
        self.assertEqual(self.request('/save/file', example())[0], 404)
        for headers in ({'Origin': 'https://example.invalid'}, {'Origin': 'null'},
                        {'Host': 'other.invalid'}, {'X-WB-Confirmed': ''}):
            self.assertEqual(self.request(data=example(), headers=headers)[0], 403)
        self.assertEqual(self.request(data=example(), headers={'Content-Type': 'text/plain'})[0], 415)

    def test_disabled_and_missing_config_do_not_call_provider(self):
        with patch.object(tutor, 'openrouter', side_effect=AssertionError) as api, \
             patch.dict(tutor.os.environ, {'OPENROUTER_API_KEY': ''}):
            for model in (None, next(iter(tutor.OR_ROUTE))):
                with patch.object(self.server, 'model', model):
                    config = json.loads(self.request('/tutor/config')[1])
                    self.assertFalse(config['enabled'])
                    self.assertEqual(self.request(data=example())[0], 503)
            api.assert_not_called()

    def test_mock_receipt_rejects_replays_and_logs_no_body(self):
        body = example()
        self.assertEqual(json.loads(self.request('/tutor/config')[1])['mode'], 'mock')
        log = io.StringIO()
        with contextlib.redirect_stdout(log), contextlib.redirect_stderr(log), \
             patch.object(tutor, 'openrouter', side_effect=AssertionError) as api:
            status, raw = self.request(data=body)
            self.assertEqual(status, 200)
            self.assertEqual(json.loads(raw), {
                'actionId': 'a-1', 'attemptId': 't-1', 'target': 'vapor', 'verdict': 'corrected',
                'evidence': {'targets': ['vapor', 'evaporation']}})
            self.assertEqual(self.request(data=body)[0], 409)
            api.assert_not_called()
        self.assertEqual(log.getvalue(), '')
        self.assertNotIn(b'Check this line', raw)

    def test_invalid_fields_and_oversized_inputs(self):
        for update in [dict(marks=[]), dict(lesson='private'), dict(step=True), dict(target='unseen'),
                       dict(allowedTargets=['parallel']), dict(observed={}), dict(visible=[{'raw': 1}]),
                       dict(question='x' * 601), dict(draft='private'), dict(apiKey='private'),
                       dict(marks=[dict(example()['marks'][0], points=[[1601, 10]])]),
                       dict(marks=[dict(example()['marks'][0], image='private')])]:
            self.assertEqual(self.request(data=example() | update)[0], 400)
        self.assertEqual(self.request(data={'question': 'x' * tutor.LIMIT})[0], 413)

    def test_parallel_attempt_for_active_action_is_rejected(self):
        p = example() | {'actionId': 'active', 'attemptId': 'active-1'}
        entered, finish = threading.Event(), threading.Event()
        results = []

        async def delayed(data, _model, _timeout):
            entered.set()
            finish.wait(timeout=2)
            return tutor.fixture(data)

        with patch.object(tutor, 'resolve', delayed):
            worker = threading.Thread(target=lambda: results.append(self.request(data=p)[0]))
            worker.start()
            try:
                self.assertTrue(entered.wait(timeout=2))
                self.assertEqual(self.request(data=p | {'attemptId': 'active-2'})[0], 409)
            finally:
                finish.set()
                worker.join()
        self.assertEqual(results, [200])

    def test_provider_request_has_no_local_receipts_or_answer_key(self):
        p = example()
        p['allowedTargets'] = ['vapor', 'evaporation']
        p['visible'] = ['Vapor to droplets', 'Evaporation']
        body = tutor.model_body(p, next(iter(tutor.OR_ROUTE)))
        self.assertFalse(body['provider']['allow_fallbacks'])
        self.assertEqual(len(body['provider']['order']), 1)
        user = json.loads(body['messages'][1]['content'])
        self.assertFalse({'actionId', 'attemptId', 'observed', 'verdict', 'evidence'} & user.keys())
        self.assertNotIn('condensation', json.dumps(body).lower())

    def test_provider_can_only_respond_with_known_facts(self):
        p = example()
        good = tutor.fixture(p)
        for update in [dict(target='unknown'), dict(verdict='pass'), dict(text='extra'),
                       dict(evidence={'targets': ['parallel']}), dict(evidence={'targets': [], 'ops': []})]:
            with self.assertRaises(ValueError):
                tutor.validate_reply(p, good | update)
        with self.assertRaises(ValueError):
            tutor.parse('{"verdict":"correct","verdict":"ignore"}')

    def test_dedicated_fixtures_for_all_four_topics(self):
        action = {'curve': 'supply', 'from': dict(supply=0, demand=0), 'to': dict(supply=2, demand=0)}
        for updates, evidence in [
            ({}, {'targets': ['vapor', 'evaporation']}),
            (dict(lesson='market', marks=[], target='supply', allowedTargets=['supply', 'demand'], action=action),
             {'targets': ['supply'], **action, 'current': {'price': 4, 'quantity': 6}}),
            (dict(lesson='plot', marks=[dict(example()['marks'][0], kind='point', points=[[1150, 520]])],
                  allowedTargets=['parabola'], target='parabola'), {'targets': ['parabola'], 'point': [2, 2]}),
            (dict(lesson='circuit', target='ammeter', allowedTargets=['ammeter', 'parallel'],
                  marks=[dict(example()['marks'][0], points=[[200, 300], [1200, 500]])]),
             {'targets': ['ammeter', 'parallel']})
        ]:
            p = example() | updates
            tutor.validate_input(p)
            result = asyncio.run(tutor.resolve(p, 'mock', 1))
            self.assertEqual(result, dict(target=p['target'], verdict='corrected', evidence=evidence))

    def test_mock_clarification_respects_an_explicit_choice(self):
        p = example() | dict(lesson='circuit', target='', allowedTargets=['ammeter','series','parallel'])
        p['marks'][0]['points'] = [[350,280], [1200,405]]
        self.assertEqual(tutor.fixture(p)['verdict'], 'clarify')
        p['target'] = 'series'
        self.assertEqual(tutor.fixture(p)['verdict'], 'correct')
        p['marks'][0]['points'][-1][1] = 520
        self.assertEqual(tutor.fixture(p)['verdict'], 'corrected')


class StreamingTests(unittest.IsolatedAsyncioTestCase):
    async def test_corrupt_or_incomplete_stream_never_commits(self):
        async def stream(lines):
            for line in lines:
                yield line
        event = 'data: {"choices":[{"delta":{"content":"{}"},"finish_reason":"stop"}]}'
        for chunks in (['data: {'], [event], ['data: [DONE]'], [event, event, 'data: [DONE]'],
                       ['data: {"error":"unexpected"}'], ['x' * (tutor.LIMIT + 1)]):
            with self.assertRaises(ValueError):
                await tutor.decode_events(stream(chunks))

    async def test_streaming_progress_cannot_extend_total_deadline(self):
        async def slow(_):
            for _ in range(30):
                await asyncio.sleep(.01)
                yield ': heartbeat'
        with patch.object(tutor, 'mock_events', slow), self.assertRaises(TimeoutError):
            await tutor.resolve(example(), 'mock', .04)
