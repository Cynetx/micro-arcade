export type ImpactStyle = 'light' | 'medium' | 'heavy' | 'rigid' | 'soft';
export type NotifyType = 'error' | 'success' | 'warning';

export interface TelegramBackButton {
  show?: () => void;
  hide?: () => void;
  onClick?: (cb: () => void) => void;
}

export interface TelegramWebApp {
  initData?: string;
  initDataUnsafe?: { user?: { first_name?: string; last_name?: string; username?: string } };
  version?: string;
  platform?: string;
  ready?: () => void;
  expand?: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  enableClosingConfirmation?: () => void;
  disableClosingConfirmation?: () => void;
  disableVerticalSwipes?: () => void;
  onEvent?: (event: string, cb: () => void) => void;
  isVersionAtLeast?: (version: string) => boolean;
  BackButton?: TelegramBackButton;
  HapticFeedback?: {
    impactOccurred?: (style: ImpactStyle) => void;
    notificationOccurred?: (type: NotifyType) => void;
    selectionChanged?: () => void;
  };
  openTelegramLink?: (url: string) => void;
  openLink?: (url: string) => void;
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

export function getTelegram(): TelegramWebApp | null {
  try {
    const tg = window.Telegram?.WebApp;
    if (!tg || typeof tg.ready !== 'function') return null;
    // The SDK script also loads in normal browsers and exposes a stub with
    // platform "unknown" and empty initData. Only real sessions count.
    const real = (typeof tg.platform === 'string' && tg.platform !== '' && tg.platform !== 'unknown') || (typeof tg.initData === 'string' && tg.initData.length > 0);
    return real ? tg : null;
  } catch {
    return null;
  }
}

export function telegramAvailable(): boolean {
  return getTelegram() !== null;
}

export function telegramUserName(): string {
  const user = getTelegram()?.initDataUnsafe?.user;
  const name = user?.first_name || user?.username || '';
  return String(name).trim().slice(0, 14);
}

let backVisible = false;

export function initTelegram(handlers: { onBack: () => void; onViewport: () => void; header?: string }): boolean {
  const tg = getTelegram();
  if (!tg) return false;
  try {
    tg.ready?.();
    tg.expand?.();
    if (tg.isVersionAtLeast?.('6.1') ?? true) {
      tg.setHeaderColor?.(handlers.header ?? '#F2ECDF');
      tg.setBackgroundColor?.(handlers.header ?? '#F2ECDF');
    }
    if (tg.isVersionAtLeast?.('7.7') ?? true) tg.disableVerticalSwipes?.();
    if (tg.isVersionAtLeast?.('6.1') ?? true) {
      tg.BackButton?.onClick?.(() => handlers.onBack());
      tg.BackButton?.hide?.();
    }
    const viewport = () => {
      window.requestAnimationFrame(() => {
        handlers.onViewport();
        window.dispatchEvent(new Event('resize'));
      });
    };
    tg.onEvent?.('viewportChanged', viewport);
    tg.onEvent?.('fullscreenChanged', viewport);
  } catch {
    /* stay playable even if an older client rejects an optional call */
  }
  return true;
}

export function setTelegramChrome(headerColor: string, bgColor: string): void {
  const tg = getTelegram();
  if (!tg) return;
  try {
    if (tg.isVersionAtLeast?.('6.1') ?? true) {
      tg.setHeaderColor?.(headerColor);
      tg.setBackgroundColor?.(bgColor);
    }
  } catch {
    /* ignore */
  }
}

export function setBackButton(visible: boolean): void {
  const tg = getTelegram();
  if (!tg?.BackButton) return;
  if (!(tg.isVersionAtLeast?.('6.1') ?? true)) return;
  if (backVisible === visible) return;
  backVisible = visible;
  try {
    if (visible) tg.BackButton.show?.();
    else tg.BackButton.hide?.();
  } catch {
    /* ignore */
  }
}

export function setClosingConfirmation(enabled: boolean): void {
  const tg = getTelegram();
  if (!tg) return;
  if (!(tg.isVersionAtLeast?.('6.2') ?? true)) return;
  try {
    if (enabled) tg.enableClosingConfirmation?.();
    else tg.disableClosingConfirmation?.();
  } catch {
    /* ignore */
  }
}

export function hapticImpact(style: ImpactStyle = 'light'): void {
  const tg = getTelegram();
  if (tg) {
    try {
      tg.HapticFeedback?.impactOccurred?.(style);
    } catch {
      /* ignore */
    }
    return;
  }
  try {
    navigator.vibrate?.(style === 'heavy' ? 18 : style === 'medium' ? 12 : 7);
  } catch {
    /* ignore */
  }
}

export function hapticNotify(type: NotifyType = 'success'): void {
  const tg = getTelegram();
  if (tg) {
    try {
      tg.HapticFeedback?.notificationOccurred?.(type);
    } catch {
      /* ignore */
    }
    return;
  }
  try {
    navigator.vibrate?.(type === 'error' ? [22, 35, 22] : type === 'warning' ? [14, 28, 14] : [10, 22, 10]);
  } catch {
    /* ignore */
  }
}

export function hapticSelect(): void {
  const tg = getTelegram();
  try {
    tg?.HapticFeedback?.selectionChanged?.();
  } catch {
    /* ignore */
  }
}

export function openTelegramShare(url: string, text: string): boolean {
  const tg = getTelegram();
  if (!tg) return false;
  try {
    const share = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
    if (typeof tg.openTelegramLink === 'function') {
      tg.openTelegramLink(share);
      return true;
    }
    if (typeof tg.openLink === 'function') {
      tg.openLink(share);
      return true;
    }
  } catch {
    /* fall through to the browser share sheet */
  }
  return false;
}

export function telegramInitData(): string {
  try {
    const data = getTelegram()?.initData;
    return typeof data === 'string' ? data : '';
  } catch {
    return '';
  }
}

export function openTelegramUrl(url: string): void {
  try {
    const tg = getTelegram();
    if (tg) {
      if (/^https:\/\/t\.me\//i.test(url) && typeof tg.openTelegramLink === 'function') {
        tg.openTelegramLink(url);
        return;
      }
      if (typeof tg.openLink === 'function') {
        tg.openLink(url);
        return;
      }
    }
  } catch {
    /* fall through to window.open */
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}
