"""Read the iB-WRB333N admin UI using the owner's password only."""
from base64 import b64encode
from pathlib import Path
import httpx
from dotenv import dotenv_values

ROOT=Path(__file__).resolve().parents[1]
URL='http://192.168.1.1'

def open_session():
    password=dotenv_values(ROOT/'.env').get('ROUTER_PASSWORD')
    if not password:
        raise ValueError('Router password not set')
    client=httpx.Client(base_url=URL,timeout=5,trust_env=False,follow_redirects=False)
    try:
        page=client.get('/login.html')
        if 'action="/login/Auth"' not in page.text:
            raise ValueError('Unexpected login form')
        response=client.post('/login/Auth',data={'password':b64encode(password.encode()).decode()})
        if response.status_code not in (200,302,303):
            raise ValueError('Router login unavailable')
        home=client.get('/index.html')
        if home.status_code!=200 or '/login/Auth' in home.text:
            raise ValueError('Router did not open the admin page')
        return client,home.text
    except Exception:
        client.close()
        raise

import threading
import time
import math

_lock=threading.Lock()
_session=None
_cached=None
_retry=0

def number(value):
    v=float(value)
    if not math.isfinite(v) or v<0:
        raise ValueError('Invalid router reading')
    return v

def snapshot(client):
    def get(page,modules):
        r=client.get('/goform/'+page,params={'modules':modules})
        if r.status_code!=200:
            raise ValueError('Session expired')
        return r.json()
    info=get('getStatus','internetStatus,deviceStatistics,systemInfo')
    counts=info['deviceStastics']
    flag=str(info['internetStatus']['wanConnectStatus'])[2:3]
    if flag not in ('0','1'):
        raise ValueError('Unexpected WAN status')
    result={'connected':flag=='1','count':int(counts['statusOnlineNumber']),
            'down':number(counts['statusDownSpeed']),'up':number(counts['statusUpSpeed'])}
    if result['connected']:
        result['seconds']=int(number(info['systemInfo']['wanConnectTime']))
    try:
        ssid=get('getWifi','wifiBasicCfg')['wifiBasicCfg'].get('wifiSSID')
        if ssid:result['ssid']=str(ssid)
    except (httpx.HTTPError,ValueError,KeyError,TypeError):
        pass
    try:
        clients=get('getQos','onlineList')['onlineList']
        result['clients']=[{'name':str(x.get('qosListRemark') or x.get('qosListHostname') or ''),
                            'ip':str(x['qosListIP'])} for x in clients]
        traffic={x['ip']:x for x in get('getTrafficStatistics','trafficStat')['trafficStat']}
        for item in result['clients']:
            sample=traffic.get(item['ip'])
            if sample:
                item.update(sent=number(sample['sentBts']),received=number(sample['receivedBts']))
    except (httpx.HTTPError,ValueError,KeyError,TypeError):
        pass
    return result

def network():
    global _session,_cached,_retry
    with _lock:
        if time.monotonic()<_retry:return _cached
        if not dotenv_values(ROOT/'.env').get('ROUTER_PASSWORD'):
            return {'error':'Not set up'}
        try:
            if _session is None:
                _session,_=open_session()
            _cached=snapshot(_session)
            _retry=time.monotonic()+30
        except (httpx.HTTPError,ValueError,KeyError,TypeError,AttributeError):
            if _session:_session.close()
            _session=None
            _cached={'error':'Router unavailable'}
            _retry=time.monotonic()+90
        return _cached
