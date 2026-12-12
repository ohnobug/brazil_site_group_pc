// HTTP CONNECT via the proxy explicitly supplied by the user. No credentials.
const http=require('http'),host=process.argv[2],port=process.argv[3];
if(!['46.250.237.49','216.128.173.106','github.com','ssh.github.com'].includes(host)||!['22','443'].includes(port))throw Error('Outside editorial transport scope');
const fail=e=>{process.stderr.write('Editorial proxy: '+e.message+'\n');process.exit(1)};
const request=http.request({host:'127.0.0.1',port:7891,method:'CONNECT',path:host+':'+port,timeout:15000});
request.on('connect',(response,socket,head)=>{if(response.statusCode!==200){socket.destroy();return fail(Error('CONNECT '+response.statusCode))}request.setTimeout(0);socket.on('error',fail);if(head.length)process.stdout.write(head);process.stdin.pipe(socket);socket.pipe(process.stdout);socket.on('end',()=>process.exit(0));});
request.on('timeout',()=>request.destroy(Error('CONNECT timeout')));request.on('error',fail);request.end();
