// Stand-in for the bare `postprocessing` import inside the n8ao bundle (build-time alias in vite.config.ts).
// N8AO exports two passes: N8AOPass (extends three's Pass, used by this project) and N8AOPostPass (extends the
// pmndrs `Pass` from the `postprocessing` package, which declares three < 0.188). We never use N8AOPostPass, so
// the unused import resolves here to three's Pass instead of installing an incompatible postprocessing version.
export { Pass } from 'three/addons/postprocessing/Pass.js';
