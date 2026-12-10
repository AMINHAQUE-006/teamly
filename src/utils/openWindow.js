const openWindow = (href, { target }) => {
  if (typeof window === "undefined" || !href) return;
  window.open(href, target);
};

const openNewTab = (href, options) => {
  openWindow(href, options);
};

export { openNewTab };
