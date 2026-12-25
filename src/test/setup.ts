import "@testing-library/jest-dom";

// jsdom does not implement scrollIntoView; components that call it need a stub.
if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {};
}

// jsdom logs an error instead of scrolling the window.
window.scrollTo = () => {};

// jsdom does not implement object URLs; the file-download path needs them to
// exist before a test can spy on them.
if (!URL.createObjectURL) {
  URL.createObjectURL = () => "blob:jsdom-stub";
  URL.revokeObjectURL = () => {};
}

// jsdom ships Blob and File without the text() every browser has, so the
// play-import path reads through FileReader here instead.
if (!Blob.prototype.text) {
  Blob.prototype.text = function readBlobAsText(this: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsText(this);
    });
  };
}
