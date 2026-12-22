import {prefix} from '../ui/scope';
import { useEffect, useState } from 'react';
import { getModel } from '../catalog/modelDb';
import { modelKey } from '../catalog/customModules';

const cache = new Map<string, Promise<string | null>>();

/** URL dùng được cho loader: đường dẫn thường giữ nguyên; 'idb:...' đọc từ IndexedDB thành blob URL. */
function resolve(ref: string): Promise<string | null> {
  if (!ref.startsWith('idb:')) return Promise.resolve(ref);
  const cacheKey=prefix+ref;
  let p = cache.get(cacheKey);
  if (!p) {
    const key = modelKey(ref);
    p = key
      ? getModel(key).then((blob) => (blob ? URL.createObjectURL(blob) : null)).catch(() => null)
      : Promise.resolve(null);
    cache.set(cacheKey, p);
  }
  return p;
}

/** null khi không có mô hình, đang tải, hoặc không tìm thấy file (khi đó hiển thị khối hộp). */
export function useModelUrl(ref?: string): string | null {
  const [model,setModel]=useState<{ref:string,url:string|null}>();
  useEffect(() => {
    let alive = true;
    if (ref) resolve(ref).then((u) => alive && setModel({ref,url:u}));
    return () => {
      alive = false;
    };
  }, [ref]);
  return model && model.ref===ref ? model.url : null;
}
