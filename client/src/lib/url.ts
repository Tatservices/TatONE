export const openModalParam = (name: string) => {
  const sp = new URLSearchParams(window.location.search);
  sp.set('modal', name);
  history.pushState(null, '', `${location.pathname}?${sp.toString()}`);
};

export const closeModalParam = () => {
  const sp = new URLSearchParams(window.location.search);
  sp.delete('modal');
  history.pushState(null, '', `${location.pathname}?${sp.toString()}`);
};

export const currentModal = () => new URLSearchParams(location.search).get('modal');