let refreshPromise = null;

export function withSharedRefresh(refreshRequest) {
  if (!refreshPromise) {
    refreshPromise = Promise.resolve()
      .then(refreshRequest)
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}
