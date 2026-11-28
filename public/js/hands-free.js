const playbackBuffer = 400;

export function createHandsFree({ canListen, listen, onChange }, clock = globalThis) {
  let state = 'off';
  let reason = null;
  let pending;
  let retriedSilence = false;

  function change(next, cause = null) {
    clock.clearTimeout(pending);
    pending = undefined;
    if (state === next && reason === cause) return;
    state = next;
    reason = cause;
    onChange(state);
  }

  function queue() {
    if (state !== 'active' || pending !== undefined) return;
    pending = clock.setTimeout(() => {
      pending = undefined;
      if (state === 'active' && canListen()) listen();
    }, playbackBuffer);
  }

  return {
    get state() { return state; },
    get reason() { return reason; },
    start() { retriedSilence = false; change('active'); queue(); },
    pause(cause = 'manual') {
      if (state === 'active' || (state === 'paused' && reason === 'review' && cause !== 'review')) change('paused', cause);
    },
    resumeAfterReview() {
      if (state === 'paused' && reason === 'review') {
        retriedSilence = false;
        change('active');
      }
    },
    noteSpeech() { retriedSilence = false; },
    retrySilence() {
      if (state !== 'active' || retriedSilence) return false;
      retriedSilence = true;
      queue();
      return true;
    },
    stop() { change('off'); },
    queue,
  };
}
