let state = {};
let defaultState = {};
const listeners = new Set();

export function initializeStore(initialState) {
  defaultState = cloneState(initialState);
  state = cloneState(initialState);
  notify();
}

export function getState() {
  return state;
}

export function setState(update) {
  const partialState = typeof update === 'function' ? update(state) : update;
  state = mergeState(state, partialState);
  notify();
}

export function resetState() {
  state = cloneState(defaultState);
  notify();
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify() {
  listeners.forEach((listener) => listener(state));
}

function mergeState(currentState, partialState) {
  return {
    ...currentState,
    ...partialState
  };
}

function cloneState(value) {
  return JSON.parse(JSON.stringify(value));
}
