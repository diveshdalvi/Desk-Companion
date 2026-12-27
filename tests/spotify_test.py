import os, tempfile, secrets
from unittest.mock import patch
from urllib.parse import urlparse,parse_qs
import httpx

with tempfile.TemporaryDirectory() as tmp:
    os.environ['DESK_DB']=tmp+'/db.sqlite'
    os.environ['TABLET_TOKEN']=secrets.token_urlsafe()
    from server.main import app
    from fastapi.testclient import TestClient
    from server import spotify
    client=TestClient(app,base_url='http://127.0.0.1:8000',client=('127.0.0.1',1234),follow_redirects=False)
    headers={'Authorization':'Bearer '+os.environ['TABLET_TOKEN']}
    def response(code,body):
        return httpx.Response(code,json=body,request=httpx.Request('GET','https://example.com'))
    with patch.object(spotify,'dotenv_values',return_value={'SPOTIFY_CLIENT_ID':'test','SPOTIFY_CLIENT_SECRET':'test'}):
        result=client.post('/api/v1/spotify/connect',data={'token':os.environ['TABLET_TOKEN']})
        state=parse_qs(urlparse(result.headers['location']).query)['state'][0]
        assert client.get('/api/v1/spotify/callback?code=a&state=wrong').status_code==400
        with patch.object(httpx,'post',return_value=response(200,dict(access_token='test',refresh_token='refresh',expires_in=3600))) as exchange:
            assert client.get('/api/v1/spotify/callback?code=a&state='+state).status_code==303
            spotify.expires=0
            with patch.object(httpx,'request',return_value=response(200,{'item':{'name':'Track'},'is_playing':True})) as call:
                assert client.get('/api/v1/media',headers=headers).json()['title']=='Track'
                assert exchange.call_count==2
                assert client.post('/api/v1/media/play').status_code==401
                for cmd in ['play','pause','next','previous','volume?volume=35']:
                    assert client.post('/api/v1/media/'+cmd,headers=headers).json()['status']=='OK'
                assert client.post('/api/v1/media/volume?volume=101',headers=headers).status_code==400
                assert client.post('/api/v1/media/unknown',headers=headers).status_code==400
                call.return_value=response(429,{})
                assert client.get('/api/v1/media',headers=headers).json()['retry']>=30
    print('Spotify simulated flow OK')
