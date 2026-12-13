// 资源包加载：core 常驻，回廊按段懒加载（assets/packs/<id>/manifest.json）
function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('图片加载失败: ' + url));
    img.src = url;
  });
}

export async function loadPack(id, audio) {
  const base = new URL(`assets/packs/${id}/`, document.baseURI);
  const res = await fetch(new URL('manifest.json', base));
  if (!res.ok) throw new Error(`资源包 ${id} 清单读取失败 (${res.status})`);
  const manifest = await res.json();

  const images = {};
  const imageEntries = Object.entries(manifest.images || {});
  const imageResults = await Promise.all(
    imageEntries.map(([key, path]) => loadImage(new URL(path, base).href).then((img) => [key, img]))
  );
  for (const [key, img] of imageResults) images[key] = img;

  if (audio && manifest.audio) {
    for (const [event, files] of Object.entries(manifest.audio)) {
      await audio.register(event, files.map((f) => new URL(f, base).href));
    }
  }
  return { id, images, manifest };
}
