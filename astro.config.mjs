import { defineConfig } from "astro/config";
import preact from "@astrojs/preact";
export default defineConfig({
  output:"static",
  publicDir:"./.astro-public",
  build:{format:"file"},
  integrations:[preact()],
  trailingSlash:"never",
  vite:{build:{sourcemap:false}}
});
