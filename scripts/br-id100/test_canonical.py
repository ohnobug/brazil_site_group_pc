import unittest
from canonical_edge import render


class MapTests(unittest.TestCase):
    src = (b'server {\nserver_name example.com www.example.com;\nlocation / { proxy_pass http://backend; }\n}\n'*2+
           b'server {\nserver_name second.com;\nlocation / { return 404; }\n}\n')
    routes = {'example.com':['/jogos/', '/jogos/fruit-party/']}

    def test_redirects_are_explicit(self):
        sites,mapping = render(self.src,{'example.com'},self.routes)
        self.assertEqual(sites.count(b'return 301 $journal_canonical_20$is_args$args;'),2)
        self.assertIn(b'"GET:example.com:/jogos" https://example.com/jogos/;',mapping)
        self.assertIn(b'"HEAD:www.example.com:/jogos/fruit-party" https://example.com/jogos/fruit-party/;',mapping)
        self.assertNotIn(b'second.com',mapping)
        self.assertNotIn(b'POST:',mapping)
        self.assertNotIn(b'/jogos/"',mapping)
        self.assertTrue(sites.endswith(self.src[self.src.rindex(b'server {'):]))

    def test_reject_unexpected_routes(self):
        for path in ('/','//example.com/', '/a/../b/', '/about', '/a/?x'):
            with self.assertRaises(AssertionError):
                render(self.src,{'example.com'},{'example.com':[path]})

    def test_missing_vhost(self):
        with self.assertRaises(AssertionError):
            render(b'',{'example.com'},self.routes)

    def test_no_targets(self):
        self.assertEqual(render(self.src,set(),self.routes),(self.src,None))


if __name__=='__main__':
    unittest.main()
