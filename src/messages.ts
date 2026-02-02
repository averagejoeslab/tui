/**
 * Built-in message types
 */

/**
 * Quit message - signals the program should exit
 */
export class QuitMsg {
  readonly type = 'quit' as const;
}

/**
 * Key press message
 */
export class KeyMsg {
  readonly type = 'key' as const;
  constructor(
    public readonly key: string,
    public readonly ctrl: boolean = false,
    public readonly alt: boolean = false,
    public readonly shift: boolean = false,
    public readonly sequence: string = ''
  ) {}

  /** Check if this is a specific key */
  is(key: string): boolean {
    return this.key === key;
  }

  /** Check if this is Ctrl+key */
  isCtrl(key: string): boolean {
    return this.ctrl && this.key === key;
  }

  /** Check if this is Alt+key */
  isAlt(key: string): boolean {
    return this.alt && this.key === key;
  }
}

/**
 * Window size message
 */
export class WindowSizeMsg {
  readonly type = 'windowSize' as const;
  constructor(
    public readonly width: number,
    public readonly height: number
  ) {}
}

/**
 * Focus message - sent when terminal gains/loses focus
 */
export class FocusMsg {
  readonly type = 'focus' as const;
  constructor(public readonly focused: boolean) {}
}

/**
 * Mouse message
 */
export class MouseMsg {
  readonly type = 'mouse' as const;
  constructor(
    public readonly x: number,
    public readonly y: number,
    public readonly button: 'left' | 'middle' | 'right' | 'none',
    public readonly action: 'press' | 'release' | 'move' | 'scroll',
    public readonly ctrl: boolean = false,
    public readonly alt: boolean = false,
    public readonly shift: boolean = false
  ) {}
}

/**
 * Paste message - sent when text is pasted (bracketed paste mode)
 */
export class PasteMsg {
  readonly type = 'paste' as const;
  constructor(public readonly text: string) {}
}

/**
 * Tick message - sent by timer commands
 */
export class TickMsg {
  readonly type = 'tick' as const;
  constructor(
    public readonly time: Date = new Date(),
    public readonly id?: string
  ) {}
}

/**
 * Error message - sent when an error occurs
 */
export class ErrorMsg {
  readonly type = 'error' as const;
  constructor(public readonly error: Error) {}
}

/**
 * Custom message with a tag and payload
 */
export class CustomMsg<T = unknown> {
  readonly type = 'custom' as const;
  constructor(
    public readonly tag: string,
    public readonly payload: T
  ) {}
}

/**
 * Check if a message is a QuitMsg
 */
export function isQuitMsg(msg: unknown): msg is QuitMsg {
  return msg instanceof QuitMsg;
}

/**
 * Check if a message is a KeyMsg
 */
export function isKeyMsg(msg: unknown): msg is KeyMsg {
  return msg instanceof KeyMsg;
}

/**
 * Check if a message is a WindowSizeMsg
 */
export function isWindowSizeMsg(msg: unknown): msg is WindowSizeMsg {
  return msg instanceof WindowSizeMsg;
}

/**
 * Check if a message is a MouseMsg
 */
export function isMouseMsg(msg: unknown): msg is MouseMsg {
  return msg instanceof MouseMsg;
}

/**
 * Check if a message is a FocusMsg
 */
export function isFocusMsg(msg: unknown): msg is FocusMsg {
  return msg instanceof FocusMsg;
}

/**
 * Check if a message is a PasteMsg
 */
export function isPasteMsg(msg: unknown): msg is PasteMsg {
  return msg instanceof PasteMsg;
}

/**
 * Check if a message is a TickMsg
 */
export function isTickMsg(msg: unknown): msg is TickMsg {
  return msg instanceof TickMsg;
}

/**
 * Check if a message is an ErrorMsg
 */
export function isErrorMsg(msg: unknown): msg is ErrorMsg {
  return msg instanceof ErrorMsg;
}

/**
 * Check if a message is a CustomMsg with a specific tag
 */
export function isCustomMsg<T>(msg: unknown, tag?: string): msg is CustomMsg<T> {
  if (!(msg instanceof CustomMsg)) return false;
  if (tag !== undefined && msg.tag !== tag) return false;
  return true;
}
