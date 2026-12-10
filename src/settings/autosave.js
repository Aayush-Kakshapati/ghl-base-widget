
export function createAutosaver({ save, onStatus, onSaved, onError, delay = 400 }) {
  let pending = {};
  let timer = null;
  let inFlight = false;

  async function flush() {
    clearTimeout(timer);
    timer = null;
    if (inFlight || !Object.keys(pending).length) return;

    const batch = pending;
    pending = {};
    inFlight = true;
    onStatus("saving");

    let result;
    let failure = null;
    try {
      result = await save(batch);
    } catch (err) {
      failure = err;
    }
    inFlight = false;

    const idle = !Object.keys(pending).length;

    if (failure) {
      // Keep newer edits to the same field; roll back the rest.
      onError(failure, batch, Object.keys(pending));
      onStatus("error", failure.message);
    } else if (idle) {
      onStatus("saved");
      onSaved(result);
    }

    if (!idle) flush();
  }

  return {
    queue(fields, { immediate = false } = {}) {
      Object.assign(pending, fields);
      onStatus("pending");
      clearTimeout(timer);
      if (immediate) flush();
      else timer = setTimeout(flush, delay);
    },
    // Resolves when the queue has drained (used by tests and before unload).
    flush,
    // Like flush, but also waits for a request that is already in flight, so
    // callers (e.g. "Refresh preview") see the saved data. Gives up after 10s.
    async settled() {
      const deadline = Date.now() + 10000;
      await flush();
      while ((inFlight || Object.keys(pending).length) && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 25));
        if (!inFlight && Object.keys(pending).length) await flush();
      }
    },
    get busy() {
      return inFlight || Object.keys(pending).length > 0;
    },
  };
}
