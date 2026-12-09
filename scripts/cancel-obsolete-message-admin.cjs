const fs=require('node:fs'),vm=require('node:vm');
// Cancel only our superseded first admin build, never a shared job or new build.
let code=fs.readFileSync(__dirname+'/ci-site-messages.cjs','utf8');
const guard="state=json.load(call('/job/'+JOB+'/1/api/json?tree=building,actions[lastBuiltRevision[SHA1]]'))\n old=[a['lastBuiltRevision']['SHA1'] for a in state['actions'] if 'lastBuiltRevision' in a]\n if state['building'] and old==['5e02a1c1474d9f101fa8fbe9325301d9050d057e']:\n  crumb=json.load(call('/crumbIssuer/api/json'));call('/job/'+JOB+'/1/stop',b'',{crumb['crumbRequestField']:crumb['crumb']}).close();print('Cancelled only superseded admin build 1')\n else: print('Obsolete build already finished; no action')\n ";
code=code.replace("lines=call('/job/'", guard.replaceAll('\n','\\n')+"lines=call('/job/'");
process.argv[2]='admin';process.argv[3]='log';
vm.runInThisContext('(function(require){'+code+'\n})')(require);
