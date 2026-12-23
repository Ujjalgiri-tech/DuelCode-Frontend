import '@testing-library/jest-dom';

// jsdom does not provide IntersectionObserver. Motion's whileInView and the
// lazy code showcase use it in browsers; this stub keeps unit tests working.
if (typeof globalThis.IntersectionObserver === 'undefined') {
  globalThis.IntersectionObserver = class IntersectionObserver {
    constructor(callback) {
      this.callback = callback;
    }
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  };
}
