import os, time, httpx
from agent.stats import stats

url = os.environ['HUB_URL'].rstrip('/') + '/api/v1/agents/heartbeat'
headers = {'Authorization':'Bearer '+os.environ['DEVICE_TOKEN']}
while True:
    try:
        httpx.post(url, headers=headers, json={'id':os.environ['DEVICE_ID'],'stats':stats()},timeout=4).raise_for_status()
    except (OSError, httpx.HTTPError) as exc:
        print(type(exc).__name__, flush=True)
    time.sleep(5)
