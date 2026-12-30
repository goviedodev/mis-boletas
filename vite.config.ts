import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
	// Sin bindings remotos, el desarrollo local no necesita sesión de Cloudflare
	// (la lectura con IA falla y se usa el ingreso manual).
	plugins: [react(), cloudflare({ remoteBindings: false })],
});
