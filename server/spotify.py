"""Spotify authorization and transport stay on the hub."""
import os
import secrets
import threading
import time
from urllib.parse import urlencode,parse_qs
import httpx
from dotenv import dotenv_values
from fastapi import HTTPException,Request
from fastapi.responses import HTMLResponse,RedirectResponse

redirect='http://127.0.0.1:8000/api/v1/spotify/callback'
scope='user-read-playback-state user-read-currently-playing user-modify-playback-state'
commands={'play':'PUT','pause':'PUT','previous':'POST','next':'POST','volume':'PUT'}
mutex=threading.Lock()
pending={}
access=''
expires=0
blocked=0
cache=None
until=0

def install(app,root,read,put,private):
    def credentials():
        env=dotenv_values(root/'.env')
        return tuple(env.get(k) or os.getenv(k,'') for k in ('SPOTIFY_CLIENT_ID','SPOTIFY_CLIENT_SECRET'))

    def local(req):
        if req.client.host!='127.0.0.1' or req.headers.get('host')!='127.0.0.1:8000':
            raise HTTPException(403)

    def exchange(data):
        global access,expires
        res=httpx.post('https://accounts.spotify.com/api/token',auth=credentials(),data=data,timeout=7)
        if res.status_code==400 and res.json().get('error')=='invalid_grant':
            put('spotify_refresh',None)
        res.raise_for_status()
        obj=res.json()
        if obj.get('refresh_token'):put('spotify_refresh',obj['refresh_token'])
        access=obj['access_token']
        expires=time.time()+obj['expires_in']-60

    @app.get('/api/v1/spotify/connect',response_class=HTMLResponse)
    def form(request:Request):
        local(request)
        if not all(credentials()):return 'Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in .env, then reload.'
        return """<meta name="viewport" content="width=device-width"><title>Connect Spotify</title>
        <body style="background:#0e1014;color:white;font:18px system-ui;margin:10%">
        <h1>Connect Spotify</h1><form method="post">
        <label>Tablet token from .env <input type="password" name="token" required autocomplete="off"></label>
        <button>Continue to Spotify</button></form>"""

    @app.post('/api/v1/spotify/connect')
    async def begin(request:Request):
        local(request)
        token=parse_qs((await request.body()).decode()).get('token',[''])[0]
        if not token or not secrets.compare_digest(token.encode(),os.getenv('TABLET_TOKEN','').encode()):
            raise HTTPException(401)
        state=secrets.token_urlsafe(32)
        pending.clear()
        pending[state]=time.time()+600
        url='https://accounts.spotify.com/authorize?'+urlencode(dict(response_type='code',client_id=credentials()[0],redirect_uri=redirect,scope=scope,state=state))
        response=RedirectResponse(url,303)
        response.set_cookie('desk_state',state,max_age=600,httponly=True,samesite='lax')
        return response

    @app.get('/api/v1/spotify/callback',response_class=HTMLResponse)
    def callback(request:Request,state:str='',code:str=''):
        global until
        local(request)
        if not code or request.cookies.get('desk_state')!=state or pending.pop(state,0)<time.time():
            raise HTTPException(400,'Authorization declined or expired. Start again.')
        with mutex:
            try:exchange(dict(grant_type='authorization_code',code=code,redirect_uri=redirect))
            except (httpx.HTTPError,ValueError,KeyError):raise HTTPException(502,'Check Spotify credentials and redirect URI.')
            until=0
        return RedirectResponse('/spotify-connected.html',303)

    def call(action='',volume=None):
        global cache,until,blocked,expires
        now=time.time()
        if now<blocked:return dict(status='Rate limited',retry=int(blocked-now)+1)
        if not action and now<until:return cache
        if not all(credentials()):return dict(status='Not set up')
        refresh=read('spotify_refresh')
        if not refresh:return dict(status='Connect on hub PC')
        try:
            for attempt in range(2):
                if time.time()>=expires:exchange(dict(grant_type='refresh_token',refresh_token=refresh))
                res=httpx.request(commands.get(action,'GET'),'https://api.spotify.com/v1/me/player'+('/'+action if action else ''),
                    headers={'Authorization':'Bearer '+access},params={'volume_percent':volume} if action=='volume' else {},timeout=6)
                if res.status_code!=401:break
                expires=0
            if res.status_code==429:
                blocked=time.time()+int(res.headers.get('Retry-After','30'))
                return dict(status='Rate limited',retry=int(blocked-time.time())+1)
            if res.status_code==403:return dict(status='Playback restricted')
            if res.status_code==404:return dict(status='No active device')
            res.raise_for_status()
            if action:
                until=0
                return dict(status='OK')
            obj=res.json() if res.content else {}
            item=obj.get('item') or {}
            device=obj.get('device') or {}
            images=(item.get('album') or {}).get('images') or item.get('images') or []
            cache=dict(status='Ready' if item else 'No active playback',
                title=item.get('name'),artist=', '.join(a['name'] for a in item.get('artists',[])),
                image=images[-1]['url'] if images else '',link=item.get('external_urls',{}).get('spotify',''),
                duration=item.get('duration_ms'),progress=obj.get('progress_ms'),playing=obj.get('is_playing',False),
                device=device.get('name'),volume=device.get('volume_percent') if device.get('supports_volume',True) else None)
            until=time.time()+3
            return cache
        except (httpx.HTTPError,ValueError,KeyError,TypeError):
            return dict(status='Spotify offline')

    @app.get('/api/v1/media',dependencies=private)
    def media():
        with mutex:return call()

    @app.post('/api/v1/media/{action}',dependencies=private)
    def control(action:str,volume:int|None=None):
        if action not in commands or action=='volume' and (volume is None or not 0<=volume<=100):
            raise HTTPException(400)
        with mutex:return call(action,volume)
