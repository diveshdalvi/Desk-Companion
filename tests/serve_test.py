import os,sys,subprocess,tempfile,time,socket,secrets,json,urllib.request,urllib.error
from pathlib import Path

with tempfile.TemporaryDirectory() as tmp:
    env=dict(os.environ,DESK_TEST="1",DESK_DB=str(Path(tmp)/'test.sqlite'))
    for k in ['TABLET','IPHONE','WINDOWS','LINUX']:
        env[k+'_TOKEN']=secrets.token_urlsafe()
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port=sock.getsockname()[1]
    env['URL']=url=f'http://127.0.0.1:{port}'
    def request(path,body=None,device='TABLET'):
        req=urllib.request.Request(url+'/api/v1/'+path,headers={'Authorization':'Bearer '+env[device+'_TOKEN'],'Content-Type':'application/json'},data=json.dumps(body).encode() if body else None)
        return json.load(urllib.request.urlopen(req,timeout=8))
    for run in range(2):
        p=subprocess.Popen([sys.executable,'-m','uvicorn','server.main:app','--port',str(port),'--log-level','error'],env=env)
        try:
            for _ in range(80):
                try:
                    data=request('organizer')
                    break
                except urllib.error.URLError: time.sleep(.15)
            else: raise RuntimeError('Startup failed')
            if run:
                assert data['items'][0][0]=='New task' and data['notes']==['Test note']
                print('SQLite restart OK')
                break
            assert not data['items'] and not data['notes']
            try: request('devices/iphone',{'battery':35},'WINDOWS')
            except urllib.error.HTTPError as e: assert e.code==401
            else: raise AssertionError('wrong token accepted')
            request('devices/iphone',{'battery':35},'IPHONE')
            state=request('state')
            assert state['iphone']['stats']['battery']==35
            for k in ('windows','linux'):
                request('agents/heartbeat',dict(id=k,stats=state['hub']['stats']),k.upper())
                assert request('state')[k]['online']
            for test in ['ui','layout']:
                subprocess.run(['node','tests/'+test+'.cjs'],env=env,check=True)
        finally:
            p.terminate()
            p.wait()
