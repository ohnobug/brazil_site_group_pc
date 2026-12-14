import copy,importlib.util,json,os,re,tempfile,threading,unittest,urllib.request,urllib.error
from pathlib import Path
from unittest.mock import patch
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('frontend',ROOT/'frontend/server.py');module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
UI=json.loads((Path(__file__).parent/'ui.json').read_text(encoding='utf-8'))
def fixtures():
    p={'id':'r140_test','key':'test','domain':'test.com','name':'Test Library','country':'ID','countryName':'Indonesia','countryLocal':'Indonesia','languageName':'Bahasa Indonesia','language':'id-ID','timezone':'Asia/Jakarta','layout':0,'theme':{'paper':'#fafbf7','text':'#23312a','ink':'#305948','onInk':'#ffffff'},'ui':UI,'marker':'home-test','entries':[{'id':'home-test','path':'/','kind':'home'},{'id':'guide-test','path':'/read/mobile','kind':'mobile','image':'/regional140/source/test/'+'a'*20+'.png','sourcePath':'/app.html'},{'id':'game-test','path':'/read/game','kind':'game','image':'/regional140/source/test/'+'b'*20+'.png','sourcePath':'/fortune.html'}]}
    data={'site':{'id':p['id'],'domain':p['domain'],'name':p['name'],'description':'A useful library for readers in Indonesia','umami':{'websiteId':'tracker-test','domain':p['domain'],'scriptUrl':'https://stats.example.com/script.js'}},'categories':[{'id':'mobile','name':'Mobile guides','slug':'mobile'},{'id':'game','name':'Game introductions','slug':'games'}],'articles':[{'id':'home-test','title':'Home','slug':'home','body':'<p>Original home notes.</p>','categoryId':'mobile','summary':'Home notes'},{'id':'guide-test','title':'Checking mobile access','slug':'mobile','body':'<p>This complete native paragraph explains checking the provider and reading official requirements before downloading any application.</p><h2>Device checks</h2><p>Use your own browser.</p>','categoryId':'mobile','summary':'Read before downloading software.'},{'id':'game-test','title':'Game rules and probability','slug':'game','body':'<p>Read the rules for the exact game version. A theoretical return never predicts a personal session or promises a future result.</p>','categoryId':'game','summary':'Rules and probability, explained.'}],'ads':[]}
    return p,data
class Reader:
    def __init__(self,data):self.data=data;self.calls=0
    def read(self):self.calls+=1;return self.data
class FrontendTests(unittest.TestCase):
    def setUp(self):self.p,self.data=fixtures();self.reader=Reader(self.data);self.temp=tempfile.TemporaryDirectory();self.site=module.Site(self.p,self.reader,self.temp.name)
    def tearDown(self):self.temp.cleanup()
    def get(self,path='/',host='test.com',method='GET'):return self.site.response(method,host,path)
    def test_home_is_readable_without_scripts_and_uses_native_content(self):
        status,headers,raw=self.get();body=raw.decode();self.assertEqual(status,200);self.assertEqual(body.count('<h1>'),1);self.assertIn('Checking mobile access',body);self.assertIn('This complete native paragraph explains checking the provider',body);self.assertIn('lang="id-ID"',body);self.assertIn('Asia/Jakarta',body);self.assertIn('https://test.com/',body);self.assertIn('tracker-test',body)
    def test_all_six_families_keep_readable_real_content(self):
        for family in range(6):
            self.p['layout']=family;status,_,raw=self.get();self.assertEqual(status,200);self.assertIn(f'family-{family}'.encode(),raw);self.assertIn(b'/read/game',raw)
    def test_cross_domain_requests_stop_before_upstream(self):
        self.assertEqual(self.get(host='other.com')[0],421);self.assertEqual(self.reader.calls,0)
    def test_www_uses_owned_canonical(self):
        status,headers,_=self.get('/read/game?q=abc',host='www.test.com');self.assertEqual(status,301);self.assertEqual(headers['Location'],'https://test.com/read/game?q=abc');self.assertEqual(self.reader.calls,0)
    def test_only_get_and_head_are_allowed(self):
        for method in ['POST','PUT','DELETE','PATCH','OPTIONS']:
            status,headers,_=self.get(method=method);self.assertEqual(status,405);self.assertEqual(headers['Allow'],'GET, HEAD')
        self.assertEqual(self.reader.calls,0)
    def test_private_endpoints_and_other_sites_media_are_not_exposed(self):
        for path in ['/api/workspace','/v1/admin/tasks','/regional140/source/other/'+'a'*20+'.png','/regional140/profiles/test.com.json']:
            self.assertEqual(self.get(path)[0],404)
        self.assertEqual(self.reader.calls,0)
    def test_media_is_pinned_and_path_traversal_is_rejected(self):
        target=Path(self.temp.name)/('a'*20+'.png');target.write_bytes(b'own image')
        self.assertEqual(self.get('/regional140/source/test/'+'a'*20+'.png')[2],b'own image')
        for path in ['/regional140/source/test/../server.py','/regional140/source/test/%2e%2e%2fserver.py','/regional140/source/test/logo.svg','/regional140/source/test/.env']:
            self.assertEqual(self.get(path)[0],404)
    def test_full_native_article_body_and_source_alias_are_preserved(self):
        status,_,raw=self.get('/read/mobile');self.assertEqual(status,200);self.assertIn(self.data['articles'][1]['body'].encode(),raw)
        status,headers,_=self.get('/app.html');self.assertEqual(status,301);self.assertEqual(headers['Location'],'/read/mobile')
    def test_new_cms_articles_are_readable_and_searchable_without_rebuild(self):
        self.data['articles'].append({'id':'fresh','title':'A new CMS reading','slug':'new-reading','summary':'New information','body':'<p>Uniquely fresh vocabulary.</p>','categoryId':'mobile'})
        self.assertEqual(self.get('/articles/new-reading')[0],200);self.assertIn(b'A new CMS reading',self.get('/search?q=Uniquely')[2]);self.assertIn(b'https://test.com/articles/new-reading',self.get('/sitemap.xml')[2])
    def test_search_escapes_input_and_handles_missing_results(self):
        status,headers,raw=self.get('/search?q=%3Cscript%3Ealert(1)%3C%2Fscript%3E');self.assertEqual(status,200);self.assertIn(b'&lt;script&gt;',raw);self.assertNotIn(b'<script>alert(1)</script>',raw);self.assertIn(UI['empty'].encode(),raw);self.assertEqual(headers['X-Robots-Tag'],'noindex, follow')
    def test_topic_and_game_filters_do_not_invent_results(self):
        game=self.get('/games')[2];self.assertIn(b'Game rules and probability',game);self.assertNotIn(b'Checking mobile access',game)
        topic=self.get('/topics/mobile')[2];self.assertIn(b'Checking mobile access',topic);self.assertNotIn(b'Game rules and probability',topic)
        self.assertEqual(self.get('/topics/unknown')[0],404)
    def test_pagination_rejects_invalid_pages_and_preserves_search(self):
        for n in ['0','-1','999','not-a-number']:self.assertEqual(self.get('/directory?page='+n)[0],404)
        for i in range(20):self.data['articles'].append({'id':'extra'+str(i),'title':'Extra needle '+str(i),'slug':'extra-'+str(i),'body':'<p>Useful needle information.</p>','summary':'needle','categoryId':'mobile'})
        self.assertIn(b'page=2&amp;q=needle',self.get('/search?q=needle')[2]);self.assertEqual(self.get('/search?q=needle&page=2')[0],200)
    def test_unpublished_native_articles_disappear(self):
        self.data['articles']=[a for a in self.data['articles'] if a['id']!='guide-test'];self.assertEqual(self.get('/read/mobile')[0],404);self.assertNotIn(b'Checking mobile access',self.get()[2])
    def test_empty_catalog_stays_usable(self):
        self.data['articles']=[self.data['articles'][0]];self.assertEqual(self.get()[0],200);self.assertIn(UI['empty'].encode(),self.get('/games')[2]);self.assertNotIn(b'class="story"',self.get()[2])
    def test_staging_is_noindex_and_search_stays_noindex_after_launch(self):
        self.assertEqual(self.get()[1]['X-Robots-Tag'],'noindex, follow');self.assertIn(b'Disallow: /',self.get('/robots.txt')[2])
        with patch.dict(os.environ,{'PUBLIC_INDEXING':'1'}):self.assertEqual(self.get()[1]['X-Robots-Tag'],'index, follow');self.assertEqual(self.get('/search?q=game')[1]['X-Robots-Tag'],'noindex, follow');self.assertIn(b'Sitemap: https://test.com/sitemap.xml',self.get('/robots.txt')[2])
    def test_analytics_remains_domain_scoped(self):
        self.data['site']['umami']['domain']='other.com';self.assertNotIn(b'tracker-test',self.get()[2])
    def test_managed_brand_and_advertisements_reach_pages(self):
        self.data['site']['name']='A managed new brand';self.data['ads']=[{'id':'ad','name':'Notice','placement':'home_top','kind':'code','code':'<aside>Actual managed announcement</aside>','sortOrder':0}]
        body=self.get()[2];self.assertIn(b'A managed new brand',body);self.assertIn(b'<aside>Actual managed announcement</aside>',body)
    def test_title_markup_is_escaped_in_html_and_schema(self):
        self.data['site']['name']='Example </script><script>bad()</script>';body=self.get()[2];self.assertNotIn(b'<script>bad()',body);self.assertIn(b'&lt;/script&gt;',body);self.assertIn(b'\\u003c/script>',body)
    def test_upstream_failure_returns_retry_and_no_stale_page(self):
        self.reader.read=lambda:(_ for _ in ()).throw(RuntimeError('Unavailable'));status,headers,raw=self.get();self.assertEqual(status,503);self.assertEqual(headers['Retry-After'],'60');self.assertNotIn(b'Checking mobile access',raw)
    def test_health_and_css_need_no_backend(self):
        self.assertEqual(self.get('/healthz')[0],200);self.assertEqual(json.loads(self.get('/healthz')[2])['domain'],'test.com');self.assertIn(b'.hero',self.get('/regional140/site.css')[2]);self.assertEqual(self.reader.calls,0)

class ReaderTests(unittest.TestCase):
    def response(self,data):
        class Response:
            def __enter__(self):return self
            def __exit__(self,*args):pass
            def read(self,size):return json.dumps(data).encode()
        return Response()
    def test_invalid_or_other_domain_api_data_fails_closed(self):
        p,data=fixtures()
        for altered in [{**data,'site':{**data['site'],'domain':'other.com'}},{**data,'site':{**data['site'],'id':'another'}},{**data,'articles':data['articles'][1:]},{**data,'categories':None}]:
            with patch.object(module.urllib.request,'build_opener') as opener:
                opener.return_value.open.return_value=self.response(altered)
                with self.assertRaises(ValueError):module.ContentReader(p).read()
    def test_concurrent_requests_share_one_fetch_and_expired_failures_are_not_hidden(self):
        p,data=fixtures();reader=module.ContentReader(p);results=[]
        with patch.object(module.urllib.request,'build_opener') as opener:
            opener.return_value.open.return_value=self.response(data)
            workers=[threading.Thread(target=lambda:results.append(reader.read())) for _ in range(8)]
            for t in workers:t.start()
            for t in workers:t.join()
            self.assertEqual(len(results),8);self.assertEqual(opener.return_value.open.call_count,1)
            reader.until=0;opener.return_value.open.side_effect=OSError('offline')
            with self.assertRaises(OSError):reader.read()

class HttpTests(unittest.TestCase):
    def test_http_head_gzip_and_headers(self):
        p,data=fixtures();server=module.BoundedServer(('127.0.0.1',0),module.handler(module.Site(p,Reader(data))));thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
        try:
            url='http://127.0.0.1:'+str(server.server_address[1])+'/'
            with urllib.request.urlopen(urllib.request.Request(url,headers={'Host':'test.com','Accept-Encoding':'gzip'})) as r:self.assertEqual(r.status,200);self.assertEqual(r.headers['Content-Encoding'],'gzip');self.assertEqual(r.headers['X-Content-Type-Options'],'nosniff');self.assertEqual(len(r.read()),int(r.headers['Content-Length']))
            with urllib.request.urlopen(urllib.request.Request(url,headers={'Host':'test.com'},method='HEAD')) as r:self.assertEqual(r.status,200);self.assertEqual(r.read(),b'');self.assertGreater(int(r.headers['Content-Length']),1000)
        finally:server.shutdown();server.server_close();thread.join()
if __name__=='__main__':unittest.main()
