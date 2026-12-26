export function NotFoundPage() {
  return (
    <>
      <h1 tabIndex={-1}>Not found</h1>
      <p>There is no such page in the catalog. The plugin or component may have been renamed or removed.</p>
      <p><a href="#/search">Search the catalog</a> or <a href="#/">see all plugins</a>.</p>
    </>
  );
}
