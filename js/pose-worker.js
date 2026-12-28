// Finds bodies in camera frames, off the main thread so the 3D world stays smooth.
// The shipped copy of the library has its usage reporting removed, so nothing leaves the computer.
importScripts('../vendor/vision_bundle.js', '../vendor/pose_model.js');
let task;
onmessage = async ({ data }) => {
  if (data.init) {
    const fileset = { wasmLoaderPath: data.base + 'vision_wasm_internal.js', wasmBinaryPath: data.base + 'vision_wasm_internal.wasm' };
    try {
      const model = Uint8Array.from(atob(self.POSE_MODEL), c => c.charCodeAt(0));
      const make = delegate => Vision.PoseLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetBuffer: model.slice(), delegate }, runningMode: 'VIDEO', numPoses: 2,
        minPoseDetectionConfidence: 0.5, minTrackingConfidence: 0.5
      });
      try { task = await make('GPU'); } catch (e) { task = await make('CPU'); }
      postMessage({ ready: true });
    } catch (e) { postMessage({ error: String(e && e.message || e) }); }
    return;
  }
  let people = [];
  try { people = task.detectForVideo(data.frame, data.t).landmarks; } catch (e) { postMessage({ warn: String(e) }); }
  data.frame.close();
  postMessage({ people, t: data.t });
};
