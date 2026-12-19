# Servidor local para probar el juego: como "python -m http.server", pero sin caché,
# para que el navegador cargue siempre la última versión de cada archivo.
import http.server
import sys


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
http.server.ThreadingHTTPServer(('', port), NoCache).serve_forever()
