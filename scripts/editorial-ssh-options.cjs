// Task-local transport override; no changes to user/global SSH configuration.
module.exports=()=>['-o','ConnectTimeout=15','-o','ServerAliveInterval=15','-o','ServerAliveCountMax=2',...(process.env.EDITORIAL_SSH_PROXY==='1'?['-o','ProxyCommand=node '+__dirname.replaceAll('\\','/')+'/ssh-editorial-http-connect.cjs %h %p']:[])];
