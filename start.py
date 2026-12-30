#!/usr/bin/env python3
# GrossHub 1-Click Local Server Launcher
# Starts a local HTTP server for desktop and mobile phone devices.

import os
import sys
import socket
import webbrowser
import threading
import time
from http.server import HTTPServer, SimpleHTTPRequestHandler

DEFAULT_PORT = 8080
HOST = "0.0.0.0"

# Terminal formatting
ESC = chr(27)
GREEN = ESC + "[92m"
CYAN = ESC + "[96m"
YELLOW = ESC + "[93m"
BOLD = ESC + "[1m"
RESET = ESC + "[0m"

def get_local_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
    except Exception:
        ip = "127.0.0.1"
    finally:
        s.close()
    return ip

def is_port_available(port):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        try:
            s.bind((HOST, port))
            return True
        except OSError:
            return False

def find_available_port(start_port=DEFAULT_PORT, max_attempts=20):
    for port in range(start_port, start_port + max_attempts):
        if is_port_available(port):
            return port
    return None

def open_browser(url, delay=0.5):
    time.sleep(delay)
    try:
        webbrowser.open(url)
    except Exception as e:
        print("Note: Could not open browser automatically (" + str(e) + "). Visit: " + url)

class CustomHandler(SimpleHTTPRequestHandler):
    def _send_json(self, status_code, payload):
        import json
        self.send_response(status_code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.end_headers()
        self.wfile.write(json.dumps(payload).encode('utf-8'))

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.end_headers()

    def do_POST(self):
        clean_path = self.path.split('?')[0].split('#')[0]

        # ntfy Push Notification Proxy (bypasses ntfy.sh browser Origin 403 block)
        if clean_path == '/api/notify-ntfy':
            import urllib.request
            import urllib.error
            import json

            try:
                content_len = int(self.headers.get('Content-Length', 0))
                raw_body = self.rfile.read(content_len) if content_len > 0 else b'{}'
                payload = json.loads(raw_body.decode('utf-8'))
            except Exception as e:
                self._send_json(400, {'ok': False, 'error': f'Invalid JSON body: {e}'})
                return

            server = str(payload.pop('server', 'https://ntfy.sh') or 'https://ntfy.sh').strip().rstrip('/')
            topic = str(payload.get('topic', '') or '').strip()
            if not topic:
                self._send_json(400, {'ok': False, 'error': 'Missing ntfy topic'})
                return
            if not server.startswith('http://') and not server.startswith('https://'):
                self._send_json(400, {'ok': False, 'error': 'Invalid ntfy server URL'})
                return

            try:
                data = json.dumps(payload).encode('utf-8')
                req = urllib.request.Request(
                    server,
                    data=data,
                    method='POST',
                    headers={
                        'Content-Type': 'application/json',
                        'User-Agent': 'GrossHub-Server/1.0'
                    }
                )
                with urllib.request.urlopen(req, timeout=10) as resp:
                    resp_body = resp.read().decode('utf-8', errors='replace')
                    self._send_json(200, {'ok': True, 'status': resp.status, 'response': resp_body})
                    return
            except urllib.error.HTTPError as e:
                err_body = e.read().decode('utf-8', errors='replace')
                self._send_json(e.code, {'ok': False, 'status': e.code, 'error': err_body or str(e)})
                return
            except Exception as e:
                self._send_json(502, {'ok': False, 'error': str(e)})
                return

        self._send_json(404, {'ok': False, 'error': 'Not found'})

    def do_GET(self):
        clean_path = self.path.split('?')[0].split('#')[0]

        # WhatsApp Notification Proxy
        if clean_path == '/api/notify-whatsapp':
            from urllib.parse import urlparse, parse_qs, quote
            import urllib.request
            import json

            parsed = urlparse(self.path)
            params = parse_qs(parsed.query)
            phone = params.get('phone', [''])[0]
            apikey = params.get('apikey', [''])[0]
            text = params.get('text', [''])[0]

            if not phone or not apikey or not text:
                self.send_response(400)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(json.dumps({'error': 'Missing phone, apikey, or text'}).encode('utf-8'))
                return

            try:
                call_url = f"https://api.callmebot.com/whatsapp.php?phone={quote(phone)}&text={quote(text)}&apikey={quote(apikey)}"
                req = urllib.request.Request(call_url, headers={'User-Agent': 'GrossHub-Server/1.0'})
                with urllib.request.urlopen(req, timeout=10) as resp:
                    resp_body = resp.read().decode('utf-8', errors='replace')
                    self.send_response(200)
                    self.send_header('Content-Type', 'application/json')
                    self.send_header('Access-Control-Allow-Origin', '*')
                    self.end_headers()
                    self.wfile.write(json.dumps({'ok': True, 'response': resp_body}).encode('utf-8'))
                    return
            except Exception as e:
                self.send_response(502)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(json.dumps({'error': str(e)}).encode('utf-8'))
                return
        # Redirect legacy paths and trailing slashes to clean extensionless URLs on localhost
        if clean_path in ('/admin/', '/admin.html'):
            target = '/admin'
            if '?' in self.path:
                target += '?' + self.path.split('?', 1)[1]
            self.send_response(301)
            self.send_header('Location', target)
            self.end_headers()
            return
        elif clean_path in ('/rider/', '/rider.html'):
            target = '/rider'
            if '?' in self.path:
                target += '?' + self.path.split('?', 1)[1]
            self.send_response(301)
            self.send_header('Location', target)
            self.end_headers()
            return
        elif clean_path in ('/customer/', '/customer.html'):
            target = '/customer'
            if '?' in self.path:
                target += '?' + self.path.split('?', 1)[1]
            self.send_response(301)
            self.send_header('Location', target)
            self.end_headers()
            return
        return super().do_GET()

    do_HEAD = do_GET

    def translate_path(self, path):
        clean_path = path.split('?')[0].rstrip('/')
        if clean_path == '/admin':
            path = '/admin.html'
        elif clean_path == '/rider':
            path = '/rider.html'
        elif clean_path == '/customer':
            path = '/customer.html'
        return super().translate_path(path)

    def end_headers(self):
        # Prevent caching during development so changes appear instantly
        self.send_header("Cache-Control", "no-cache, no-store, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        self.send_header("Access-Control-Allow-Origin", "*")
        super().end_headers()

    def log_message(self, format, *args):
        sys.stderr.write("[" + time.strftime("%H:%M:%S") + "] " + (format % args) + "\n")

def print_qr_code(url):
    try:
        import qrcode
        qr = qrcode.QRCode(box_size=1, border=1)
        qr.add_data(url)
        qr.make(fit=True)
        print("  " + BOLD + "📱 SCAN TO OPEN ON YOUR MOBILE PHONE:" + RESET)
        print("")
        qr.print_ascii(invert=True)
        print("")
    except Exception:
        pass

def main():
    project_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(project_dir)

    port = find_available_port(DEFAULT_PORT)
    if not port:
        print(YELLOW + "Error: Ports " + str(DEFAULT_PORT) + "-" + str(DEFAULT_PORT+20) + " are all in use." + RESET)
        sys.exit(1)

    local_ip = get_local_ip()
    local_url = "http://localhost:" + str(port)
    mobile_url = "http://" + local_ip + ":" + str(port)

    print("")
    print(BOLD + GREEN + "======================================================" + RESET)
    print(BOLD + GREEN + "       >> GrossHub Server Running (Mobile + Web) <<   " + RESET)
    print(BOLD + GREEN + "======================================================" + RESET)
    print("")
    print("  💻 " + BOLD + "Desktop Browser:" + RESET + "    " + CYAN + local_url + "/" + RESET)
    print("  📱 " + BOLD + "Mobile Phone URL:" + RESET + "   " + CYAN + mobile_url + "/" + RESET)
    print("  📁 " + BOLD + "Serving Directory:" + RESET + "  " + project_dir)
    print("")
    print("  " + BOLD + "Quick Mobile & Desktop Portal Links:" + RESET)
    print("    * Storefront:      " + CYAN + mobile_url + "/" + RESET)
    print("    * Rider Portal:    " + CYAN + mobile_url + "/rider" + RESET + "    (Password: " + YELLOW + "rider123" + RESET + ")")
    print("    * Admin Center:    " + CYAN + mobile_url + "/admin" + RESET + "    (Password: " + YELLOW + "grosshub123" + RESET + ")")
    print("")
    print_qr_code(mobile_url + "/")
    print("  💡 " + BOLD + "Tip for Phones:" + RESET + " Ensure your phone is connected to the same Wi-Fi network.")
    print("  " + BOLD + "Press " + YELLOW + "Ctrl + C" + RESET + BOLD + " at any time to stop the server." + RESET)
    print("")

    threading.Thread(target=open_browser, args=(local_url,), daemon=True).start()

    server = HTTPServer((HOST, port), CustomHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("")
        print(YELLOW + "Stopping GrossHub server..." + RESET)
        server.server_close()
        print(GREEN + "Server stopped cleanly. Goodbye!" + RESET)
        print("")

if __name__ == "__main__":
    main()
