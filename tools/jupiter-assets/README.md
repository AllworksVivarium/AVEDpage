# Jupiter lightweight adaptation

Source: Jupiter by Nestaeric
https://sketchfab.com/3d-models/jupiter-6380860bdb4247b98b30643615c3afab
License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/

Adapted from the user-provided download: retained the main planet mesh, removed the secondary overlay meshes, converted the diffuse texture to 1024px JPEG and replaced the legacy specular material with a matte material. Original camera transforms retained in the asset; the local viewer normalizes its bounds.

Generated asset: public/assets/jupiter-lite.08782200335f.glb
Regenerate from the original GLB with: node tools/jupiter-assets/compact.cjs <original.glb>
The large original download is not included in the repository.

The local viewer uses Cache Storage and the browser HTTP cache. Change both the asset filename and cache version when replacing the model. Cache persistence remains subject to browser storage eviction.
