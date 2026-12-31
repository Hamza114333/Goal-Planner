interface GoalPlannerNativeBridge {
  isNativeAndroid?: () => boolean;
  supportsPinWidget?: () => boolean;
  pinDashboardWidget?: () => boolean;
  refreshWidgets?: () => void;
  setApiToken?: (token: string) => void;
}

declare global {
  interface Window {
    GoalPlannerNative?: GoalPlannerNativeBridge;
  }
}

export function isNativeAndroidApp(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(window.GoalPlannerNative?.isNativeAndroid?.());
  } catch {
    return false;
  }
}

export function canPinAndroidWidget(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(window.GoalPlannerNative?.supportsPinWidget?.());
  } catch {
    return false;
  }
}

export function pinAndroidDashboardWidget(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(window.GoalPlannerNative?.pinDashboardWidget?.());
  } catch {
    return false;
  }
}

export function refreshAndroidWidgets(): void {
  if (typeof window === 'undefined') return;
  try {
    window.GoalPlannerNative?.refreshWidgets?.();
  } catch {
    // ignore when running in browser
  }
}

export function syncAndroidApiToken(token: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.GoalPlannerNative?.setApiToken?.(token);
  } catch {
    // ignore when running in browser
  }
}
