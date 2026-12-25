import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

/**
 * The app loads its own bundle and nothing else: no CDN, no fonts, no
 * analytics, and no network calls at all. The policy says exactly that, so a
 * string that reached the page could not call out even if it ran.
 *
 * Build only. The dev server injects an inline React Refresh preamble and talks
 * to itself over a websocket, both of which a policy this strict would block.
 *
 * `style-src` allows inline styles because the metric bars set their width from
 * a computed value. Nothing renders raw HTML — there is no `dangerouslySetInnerHTML`
 * in the app — so there is no sink for injected CSS to arrive through.
 *
 * `frame-ancestors` is deliberately absent: browsers ignore it in a meta tag. To
 * stop this page being framed, send it as a real header from the host.
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

function contentSecurityPolicy(): Plugin {
  return {
    name: "atl-content-security-policy",
    apply: "build",
    transformIndexHtml(html) {
      // After the charset declaration, which the parser wants to see first.
      const charset = '<meta charset="UTF-8" />';
      return html.replace(
        charset,
        `${charset}\n    <meta http-equiv="Content-Security-Policy" content="${CONTENT_SECURITY_POLICY}" />`,
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), contentSecurityPolicy()],
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    globals: true,
  },
});
