// Finds bodies in camera frames, off the main thread so the 3D world stays smooth.
// The shipped copy of the library has its usage reporting removed, so nothing leaves the computer.
importScripts('../vendor/vision_bundle.js', '../vendor/pose_model.js');
let task, make, onGpu = false;
onmessage = async ({ data }) => {
  if (data.init) {
    const fileset = { wasmLoaderPath: data.base + 'vision_wasm_internal.js', wasmBinaryPath: data.base + 'vision_wasm_internal.wasm' };
    try {
      const model = Uint8Array.from(atob(self.POSE_MODEL), c => c.charCodeAt(0));
      make = delegate => Vision.PoseLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetBuffer: model.slice(), delegate }, runningMode: 'VIDEO', numPoses: 2,
        minPoseDetectionConfidence: 0.5, minTrackingConfidence: 0.5
      });
      // A graphics card can start up happily and then fail on the first picture, so try one before relying on it.
      if (softwareOnly()) await useCpu(); else try { task = await make('GPU'); const c = new OffscreenCanvas(64, 64); c.getContext('2d').fillRect(0, 0, 64, 64); task.detectForVideo(c, performance.now()); onGpu = true; } catch (e) { await useCpu(); }
      postMessage({ ready: true, gpu: onGpu });
    } catch (e) { postMessage({ error: String(e && e.message || e) }); }
    return;
  }
  let people = [];
  try { people = task.detectForVideo(data.frame, performance.now()).landmarks; } catch (e) {
    postMessage({ warn: String(e) });
    if (onGpu) try { await useCpu(); } catch (e) { postMessage({ warn: String(e) }); } // the graphics card gave up part-way through
  }
  data.frame.close();
  postMessage({ people, t: data.t });
};
async function useCpu() { onGpu = false; const old = task; task = null; try { old?.close(); } catch (e) { } task = await make('CPU'); }
// On a computer drawing without a graphics card (Mesa's llvmpipe), the library refuses to start because of the renderer's name,
// even for tracking on the processor, which works. Give it a neutral name and use the processor.
function softwareOnly() {
  const gl = new OffscreenCanvas(1, 1).getContext('webgl2'); if (!gl || !/llvmpipe/i.test(gl.getParameter(gl.RENDERER))) return false;
  const real = WebGL2RenderingContext.prototype.getParameter;
  WebGL2RenderingContext.prototype.getParameter = function (k) { return k === 0x1F01 ? 'Software renderer' : real.call(this, k); }; return true;
}
