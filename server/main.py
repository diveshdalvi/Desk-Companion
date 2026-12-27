import os, time, sqlite3, json, secrets, threading
from contextlib import closing
from pathlib import Path
import httpx
from fastapi import FastAPI, HTTPException, Request, Depends
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from agent.stats import stats

root = Path(__file__).resolve().parents[1]
load_dotenv(root/'.env')
db = os.getenv('DESK_DB', str(root/'desk.sqlite'))
app = FastAPI(docs_url=None,redoc_url=None,openapi_url=None)
api='/api/v1'
with closing(sqlite3.connect(db)) as c:
    c.execute('create table if not exists data(k text primary key,v text)')

def read(key,default=None):
    with closing(sqlite3.connect(db)) as c:
        r=c.execute('select v from data where k=?',(key,)).fetchone()
        return json.loads(r[0]) if r else default

def put(key,value):
    with closing(sqlite3.connect(db)) as c:
        c.execute('insert or replace into data values(?,?)',(key,json.dumps(value,allow_nan=False)))
        c.commit()

def auth(request,device):
    token=os.getenv(device.upper()+'_TOKEN')
    if not token or not secrets.compare_digest(request.headers.get('authorization','').encode(),('Bearer '+token).encode()):
        raise HTTPException(401,'Pair this device')

def tablet(request:Request):
    auth(request,'tablet')

private=[Depends(tablet)]
lock=threading.Lock()
@app.get(api+'/organizer',dependencies=private)
def organizer():
    return read('organizer',{'items':[],'notes':[],'pin':0,'revision':0})

@app.put(api+'/organizer',dependencies=private)
def save(body:dict):
    with lock:
        if body.get('revision')!=organizer()['revision']:
            raise HTTPException(409,'Reload before saving')
        if not isinstance(body.get('notes'),list) or not isinstance(body.get('items'),list):
            raise HTTPException(422)
        body['revision']+=1
        put('organizer',body)
        return body['revision']

def sample(device,data):
    now=time.time()
    old=read(device,{})
    history=[p for p in old.get('history',[]) if p[0]>now-300]
    if 'cpu' in data:
        history.append([now,data['cpu'],data['ram']['percent']])
    put(device,dict(stats=data,seen=now,history=history[-61:]))

@app.post(api+'/agents/heartbeat')
def beat(request:Request, body:dict):
    device=body.get('id')
    if device not in ('windows','linux'):raise HTTPException(400)
    auth(request,device)
    data=body.get('stats',{})
    if not isinstance(data,dict) or not isinstance(data.get('ram'),dict) or 'percent' not in data['ram'] or 'cpu' not in data:raise HTTPException(422)
    sample(device,data)
    return {'ok':True}

@app.post(api+'/devices/iphone')
def phone(request:Request,body:dict):
    auth(request,'iphone')
    battery=body.get('battery')
    if type(battery) not in (float,int) or not 0<=battery<=100:raise HTTPException(422)
    sample('iphone',{'battery':round(battery)})
    return {'ok':True}

@app.get(api+'/state',dependencies=private)
def state():
    with lock:
        if time.time()-read('hub',{}).get('seen',0)>=4:
            try:sample('hub',stats())
            except (OSError,ValueError):pass
    out={}
    for k in ('hub','windows','linux','iphone'):
        d=read(k,{})
        if d:
            d['age']=max(0,int(time.time()-d['seen']))
            d['online']=d['age']<30 and k!='iphone'
        out[k]=d
    return out

def fetch(url,params):
    try:
        response=httpx.get(url,params=params,timeout=8)
        response.raise_for_status()
        return response.json()
    except (httpx.HTTPError,ValueError):
        raise HTTPException(503,'Weather provider unavailable')

@app.get(api+'/cities',dependencies=private)
def cities(q:str):
    return fetch('https://geocoding-api.open-meteo.com/v1/search',{'name':q[:90],'count':8}).get('results',[])

@app.get(api+'/weather',dependencies=private)
def weather(lat:float,lon:float):
    key=f'weather:{lat}:{lon}'
    cached=read(key)
    if cached and time.time()-cached['at']<900:return cached
    args=dict(latitude=lat,longitude=lon,timezone='auto')
    forecast=fetch('https://api.open-meteo.com/v1/forecast',dict(args,current='temperature_2m,weather_code,is_day',hourly='temperature_2m',daily='temperature_2m_max,temperature_2m_min,weather_code,sunrise,sunset',forecast_days=5))
    try:aqi=fetch('https://air-quality-api.open-meteo.com/v1/air-quality',dict(args,current='us_aqi'))['current']['us_aqi']
    except (HTTPException,KeyError):aqi=None
    result=dict(at=time.time(),forecast=forecast,aqi=aqi)
    put(key,result)
    return result

from server import spotify, router

@app.get(api+'/network',dependencies=private)
def network():
    if os.getenv('DESK_TEST')=='1':return {'error':'Not set up'}
    return router.network()

spotify.install(app,root,read,put,private)

app.mount('/',StaticFiles(directory=root/'web',html=True))
