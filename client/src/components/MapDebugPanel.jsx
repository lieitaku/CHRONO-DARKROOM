import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getAllBasePresets,
  resolvePresetKey,
  setSessionPresetOverride,
  clearSessionPresetOverrides,
} from '../utils/viewPresets';

export default function MapDebugPanel({
  activeLevel,
  activeNode,
  activeCountry,
  mapApiRef,
}) {
  const [message, setMessage] = useState('');
  const [lastExport, setLastExport] = useState(null);

  useEffect(() => {
    clearSessionPresetOverrides();
    mapApiRef.current?.clearSnap?.();
    setMessage('调试模式：未锁定视角，可滚轮缩放并拖动地图；满意后再点「锁定」');
  }, [mapApiRef]);

  const presetKey = useMemo(
    () => resolvePresetKey(activeLevel, activeNode, activeCountry),
    [activeLevel, activeNode, activeCountry]
  );

  const lockCurrentView = useCallback(() => {
    const api = mapApiRef.current;
    const state = api?.getCameraState?.();
    if (!state || !presetKey) {
      setMessage('无法读取相机状态或未识别档位键');
      return;
    }

    const entry = {
      center: state.center,
      zoom: Number(state.zoom.toFixed(2)),
    };
    if (activeLevel >= 500 && drawerPaddingForLevel(activeLevel)) {
      entry.padding = { right: 0.5 };
    }

    setSessionPresetOverride(presetKey, entry);

    const all = { ...getAllBasePresets(), [presetKey]: entry };
    const json = JSON.stringify(all, null, 2);
    setLastExport(json);
    setMessage(`已锁定 ${presetKey}（session 预览）。请复制 JSON 合并到 viewPresets.json`);
  }, [mapApiRef, presetKey, activeLevel]);

  const copyExport = useCallback(async () => {
    if (!lastExport) return;
    try {
      await navigator.clipboard.writeText(lastExport);
      setMessage('已复制到剪贴板');
    } catch {
      setMessage('复制失败，请手动选择文本');
    }
  }, [lastExport]);

  const downloadPatch = useCallback(() => {
    if (!lastExport) return;
    const blob = new Blob([lastExport], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'viewPresets.patch.json';
    a.click();
    URL.revokeObjectURL(url);
    setMessage('已下载 viewPresets.patch.json');
  }, [lastExport]);

  const clearSession = useCallback(() => {
    clearSessionPresetOverrides();
    setMessage('已清除 session 覆盖，刷新后使用仓库 JSON');
  }, []);

  return (
    <div className="map-debug-panel">
      <div className="map-debug-title">MAP CALIBRATION</div>
      <p className="map-debug-key">
        KEY: <code>{presetKey || '—'}</code>
      </p>
      <p className="map-debug-hint">
        默认不锁定 · 滚轮缩放 · 拖动调位置 · 满意后点「锁定当前视角」写入 session 预览
      </p>
      <div className="map-debug-actions">
        <button type="button" className="map-debug-btn" onClick={lockCurrentView}>
          锁定当前视角
        </button>
        <button type="button" className="map-debug-btn" onClick={copyExport} disabled={!lastExport}>
          复制 JSON
        </button>
        <button type="button" className="map-debug-btn" onClick={downloadPatch} disabled={!lastExport}>
          下载 patch
        </button>
        <button type="button" className="map-debug-btn map-debug-btn--ghost" onClick={clearSession}>
          清除 session
        </button>
      </div>
      {message && <p className="map-debug-msg">{message}</p>}
      {lastExport && (
        <pre className="map-debug-json">{lastExport.slice(0, 400)}{lastExport.length > 400 ? '…' : ''}</pre>
      )}
    </div>
  );
}

function drawerPaddingForLevel(level) {
  return level >= 500;
}
