export const openModalParam = (name: string, extra?: Record<string, string>) => {
  const sp = new URLSearchParams(window.location.search);
  sp.set('modal', name);
  if (extra) Object.entries(extra).forEach(([k, v]) => sp.set(k, v));
  history.pushState(null, '', `${location.pathname}?${sp.toString()}`);
};

export const closeModalParam = () => {
  const sp = new URLSearchParams(window.location.search);
  sp.delete('modal');
  sp.delete('id');
  history.pushState(null, '', `${location.pathname}?${sp.toString()}`);
};

export const currentModal = () => new URLSearchParams(location.search).get('modal');
export const modalId = () => new URLSearchParams(location.search).get('id');