// Static asset server for the Sites preview: serves the Vite build output in dist/.
// Both pages (index.html for the PC and controller.html for the phone) are plain files.
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
