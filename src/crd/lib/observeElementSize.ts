const listeners = new Map<Element, Set<() => void>>();
let observer: ResizeObserver | undefined;

/** Read measured sizes after layout; `batched` shares one observation batch across the whole list. */
export function observeElementSize(element: Element, onResize: () => void, batched = false) {
  if (!batched) {
    const own = new ResizeObserver(onResize);
    own.observe(element);
    return () => own.disconnect();
  }
  observer ??= new ResizeObserver(entries => {
    for (const { target } of entries) {
      for (const listener of listeners.get(target) ?? []) listener();
    }
  });

  let callbacks = listeners.get(element);
  if (!callbacks) {
    callbacks = new Set();
    listeners.set(element, callbacks);
    observer.observe(element);
  }
  callbacks.add(onResize);

  return () => {
    callbacks.delete(onResize);
    if (callbacks.size === 0) {
      listeners.delete(element);
      observer?.unobserve(element);
    }
    if (listeners.size === 0) {
      observer?.disconnect();
      observer = undefined;
    }
  };
}
