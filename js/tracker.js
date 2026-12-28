// Camera in, body landmarks out. Frames are read in this browser and thrown away; nothing is saved or sent.
export class Tracker {
  constructor(onPeople) { this.onPeople = onPeople; this.people = []; this.fps = 0; }
  load() {
    return this.loading ??= new Promise((ok, no) => {
      const w = this.worker = new Worker(new URL('./pose-worker.js', import.meta.url));
      w.onmessage = ({ data }) => {
        if (data.ready) { this.gpu = data.gpu; ok(); }
        else if (data.error) no(new Error(data.error));
        else if (data.people) {
          this.busy = false; this.people = data.people;
          const now = performance.now(); this.fps += ((1000 / Math.max(1, now - (this.at || now - 50))) - this.fps) * 0.1; this.at = now;
          this.onPeople(data.people, data.t / 1000, this.video.videoWidth / this.video.videoHeight);
        }
      };
      w.onerror = e => no(new Error(e.message || 'The body tracker could not start'));
      w.postMessage({ init: true, base: new URL('../vendor/', import.meta.url).href });
    });
  }
  async start(video, stream) {
    this.video = video; video.srcObject = stream; await video.play();
    await this.load();
    let lastT = -1;
    const tick = async () => {
      if (this.stopped) return;
      if (!this.busy && video.readyState >= 2 && video.currentTime !== lastT) {
        this.busy = true; lastT = video.currentTime;
        try {
          const h = 288, w = Math.round(h * video.videoWidth / video.videoHeight);
          const frame = await createImageBitmap(video, { resizeWidth: w, resizeHeight: h }).catch(() => createImageBitmap(video)); // full size if this browser cannot shrink it
          this.worker.postMessage({ frame, t: performance.now() }, [frame]);
        } catch (e) { if (!this.busyWarned) { this.busyWarned = true; console.warn('Camera frame skipped', e); } this.busy = false; }
      }
      requestAnimationFrame(tick);
    };
    tick();
  }
}
