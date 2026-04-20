import com.sun.net.httpserver.HttpServer;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpExchange;

import java.io.*;
import java.net.InetSocketAddress;
import java.nio.file.*;
import java.util.Map;

/**
 * Tiny static file server for the NexChat frontend.
 * No Node.js, no npm — just Java!
 *
 * Usage: java StaticServer.java
 * Then open: http://localhost:5173
 */
public class StaticServer {

    private static final int PORT = 5173;
    private static final String ROOT = "."; // serve from directory where this file resides

    private static final Map<String, String> MIME = Map.of(
        "html", "text/html; charset=utf-8",
        "css",  "text/css; charset=utf-8",
        "js",   "application/javascript; charset=utf-8",
        "json", "application/json",
        "svg",  "image/svg+xml",
        "png",  "image/png",
        "jpg",  "image/jpeg",
        "ico",  "image/x-icon",
        "woff2","font/woff2"
    );

    public static void main(String[] args) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress(PORT), 0);
        server.createContext("/", new StaticHandler());
        server.start();
        System.out.println("╔════════════════════════════════════════╗");
        System.out.println("║   NexChat frontend running!            ║");
        System.out.println("║   Open: http://localhost:" + PORT + "          ║");
        System.out.println("║   Press Ctrl+C to stop.                ║");
        System.out.println("╚════════════════════════════════════════╝");
    }

    static class StaticHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange ex) throws IOException {
            String uriPath = ex.getRequestURI().getPath();

            // Default to index.html
            if (uriPath.equals("/") || uriPath.isEmpty()) uriPath = "/index.html";

            File file = new File(ROOT + uriPath.replace("/", File.separator));

            // SPA fallback — serve index.html for unknown paths
            if (!file.exists() || file.isDirectory()) {
                file = new File(ROOT + "/index.html");
            }

            String ext = "";
            int dot = file.getName().lastIndexOf('.');
            if (dot >= 0) ext = file.getName().substring(dot + 1).toLowerCase();
            String contentType = MIME.getOrDefault(ext, "application/octet-stream");

            byte[] body = Files.readAllBytes(file.toPath());

            ex.getResponseHeaders().set("Content-Type", contentType);
            ex.getResponseHeaders().set("Cache-Control", "no-cache");
            // Allow CORS for API calls during dev
            ex.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
            ex.sendResponseHeaders(200, body.length);
            try (OutputStream os = ex.getResponseBody()) { os.write(body); }
        }
    }
}
