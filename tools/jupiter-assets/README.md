# Jupiter lightweight adaptation

Source: Jupiter by Nestaeric
https://sketchfab.com/3d-models/jupiter-6380860bdb4247b98b30643615c3afab
License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/

Adapted from the user-provided download: retained the planet and original ring meshes, retained sparse blocks from the secondary particle meshes, converted the diffuse texture to 1024px JPEG and replaced the legacy specular material with a matte material. Original camera transforms retained in the asset; the local viewer normalizes against the planet bounds so the ring does not shrink the globe.

Generated asset: public/assets/jupiter-lite.fe23bb65dffe.glb
Regenerate from the original GLB with: node tools/jupiter-assets/compact.cjs <original.glb>
The large original download is not included in the repository.

The local viewer uses Cache Storage and the browser HTTP cache. Change both the asset filename and cache version when replacing the model. Cache persistence remains subject to browser storage eviction.

2026-12-31: Restored the original ring mesh and its alpha texture from the supplied GLB. Particle triangles are sampled in evenly spaced blocks (approximately 1/64), with a 512px particle texture, to reduce download size. The planet and original ring share the source transforms.
