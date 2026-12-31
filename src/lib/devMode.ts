import { useEffect, useState } from "react";
import {isTestToolsEnabled, registerTestTools, setRuntimeTestToolsEnabled,} from "../engine/gameEngine";
export const TEST_TOOLS_PASSCODE = "727";
const listeners = new Set<(enabled: boolean) => void>();
function notifyListeners(enabled: boolean) {listeners.forEach((fn) => {try {fn(enabled);} catch {}});}
export function getTestToolsEnabled(): boolean {return isTestToolsEnabled();}
export async function syncTestToolEngineBinding(enabled: boolean): Promise<void> {
  if (enabled && isTestToolsEnabled()) {
    const { runTestTool } = await import("../engine/testTools");
    registerTestTools(runTestTool);
  } else {
    registerTestTools(null);
  }
  const hasStoredOverrides = typeof window !== "undefined" && Boolean(window.localStorage?.getItem("ge_value_overrides_data"));
  if (enabled || hasStoredOverrides) {
    const { loadStoredOverrides } = await import("./valueOverrides");
    loadStoredOverrides();
  }
}
export function enableTestToolsWithCode(code: string): { ok: boolean; error?: string } {
  const normalized = String(code ?? "").trim();
  if (normalized !== TEST_TOOLS_PASSCODE) {return { ok: false, error: "Incorrect access code. Test Tools remain off." };}
  setRuntimeTestToolsEnabled(true);
  syncTestToolEngineBinding(true);
  notifyListeners(true);
  return { ok: true };
}
export function disableTestTools(): void {
  setRuntimeTestToolsEnabled(false);
  syncTestToolEngineBinding(false);
  notifyListeners(false);
}
export function subscribeTestTools(fn: (enabled: boolean) => void): () => void {listeners.add(fn); return () => {listeners.delete(fn);};}
export function useTestToolsEnabled(): boolean {
  const [enabled, setEnabled] = useState<boolean>(() => isTestToolsEnabled());
  useEffect(() => {setEnabled(isTestToolsEnabled()); return subscribeTestTools(setEnabled);}, []);
  return enabled;
}
