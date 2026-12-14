// 资源包加载：core 常驻，每 2 段回廊一个资源包按需懒加载（带并发去重缓存）
function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('图片加载失败: ' + url));
    img.src = url;
  });
}

const packPromises = new Map();
const loadedPackSet = new Set();

export function isPackLoaded(id) {
  return loadedPackSet.has(id);
}

export function getLoadedPacks() {
  return Array.from(loadedPackSet);
}

export async function loadPack(id, audio) {
  if (packPromises.has(id)) {
    return packPromises.get(id);
  }
  const job = (async () => {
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
      await Promise.all(
        Object.entries(manifest.audio).map(([event, files]) =>
          audio.register(event, files.map((f) => new URL(f, base).href))
        )
      );
    }
    loadedPackSet.add(id);
    return { id, images, manifest };
  })();

  packPromises.set(id, job);
  try {
    return await job;
  } catch (err) {
    packPromises.delete(id);
    throw err;
  }
}
