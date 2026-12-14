import html
import json
import os
import re
import unittest
from unittest.mock import patch
from test_frontend import ROOT, Reader, module

class EditionReview(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.sites = [json.loads(p.read_text('utf8')) for p in sorted((ROOT/'profiles').glob('*.json'))]

    def test_individual_front_pages(self):
        self.assertEqual(len(self.sites),140)
        for field in ('intro','summary'):
            self.assertEqual(len({p['ui'][field] for p in self.sites}),140)
        self.assertEqual(len({tuple(p['edition'][field] for field in ('hero','mast','stream','note')) for p in self.sites}),140)

    def test_index_rules_on_all_editions(self):
        with patch.dict(os.environ,{'PUBLIC_INDEXING':'1'}):
            for p in self.sites:
                rows = [dict(id=e['id'],title=e.get('seedTitle',p['name']),body='<p>Editorial</p>',slug=e['path'].split('/')[-1]) for e in p['entries']]
                site = module.Site(p,Reader({'site':p,'categories':[],'articles':rows,'ads':[]}))
                get = lambda path: site.response('GET',p['domain'],path)
                status,headers,body = get('/')
                self.assertEqual(status,200)
                self.assertEqual(headers['X-Robots-Tag'],'index, follow')
                self.assertIn('<h1>'+html.escape(p['ui']['intro'])+'</h1>',body.decode())
                self.assertNotIn('<img ',body.decode())
                links = re.findall('<loc>(.+?)</loc>',get('/sitemap.xml')[2].decode())
                self.assertGreater(len(links),1)
                for e in p['entries']:
                    eligible = not e.get('sharedText')
                    self.assertEqual('https://'+p['domain']+e['path'] in links,eligible)
                    result = get(e['path'])
                    self.assertEqual(result[0],200)
                    self.assertEqual(result[1]['X-Robots-Tag'],('index' if eligible else 'noindex')+', follow')
                for path in ['/privacy','/about','/search?q=x']:
                    self.assertEqual(get(path)[1]['X-Robots-Tag'],'noindex, follow')
