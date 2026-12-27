"""Run one hub with a LAN listener and a loopback-only OAuth listener."""
import socket
import sys
import ipaddress
import uvicorn

if __name__ == '__main__':
    host = sys.argv[1] if len(sys.argv)>1 else '127.0.0.1'
    if not ipaddress.IPv4Address(host).is_private or host=='0.0.0.0':
        raise SystemExit('Choose a private LAN address')
    sockets=[]
    for address in [(host,8765),('127.0.0.1',8000)]:
        sock=socket.socket()
        sock.bind(address)
        sockets.append(sock)
    uvicorn.Server(uvicorn.Config('server.main:app',proxy_headers=False,access_log=False)).run(sockets=sockets)
