/**
 * Key constants and parsing utilities
 */

import { KeyMsg } from './messages';

// Special key names
export const Key = {
  // Control keys
  Enter: 'enter',
  Tab: 'tab',
  Backspace: 'backspace',
  Escape: 'escape',
  Space: 'space',
  Delete: 'delete',

  // Arrow keys
  Up: 'up',
  Down: 'down',
  Left: 'left',
  Right: 'right',

  // Navigation
  Home: 'home',
  End: 'end',
  PageUp: 'pageup',
  PageDown: 'pagedown',
  Insert: 'insert',

  // Function keys
  F1: 'f1',
  F2: 'f2',
  F3: 'f3',
  F4: 'f4',
  F5: 'f5',
  F6: 'f6',
  F7: 'f7',
  F8: 'f8',
  F9: 'f9',
  F10: 'f10',
  F11: 'f11',
  F12: 'f12',

  // Modifiers (for reference)
  Ctrl: 'ctrl',
  Alt: 'alt',
  Shift: 'shift',
} as const;

/**
 * Parse a key sequence into a KeyMsg
 */
export function parseKey(data: Buffer | string): KeyMsg | null {
  const str = typeof data === 'string' ? data : data.toString('utf8');
  const bytes = typeof data === 'string' ? Buffer.from(data) : data;

  if (bytes.length === 0) return null;

  let key = '';
  let ctrl = false;
  let alt = false;
  let shift = false;

  // Check for escape sequences
  if (bytes[0] === 0x1b) {
    // ESC sequence
    if (bytes.length === 1) {
      return new KeyMsg(Key.Escape, false, false, false, str);
    }

    // Alt + key
    if (bytes.length === 2 && bytes[1] >= 0x20 && bytes[1] < 0x7f) {
      const char = String.fromCharCode(bytes[1]);
      return new KeyMsg(char.toLowerCase(), false, true, char !== char.toLowerCase(), str);
    }

    // CSI sequences (ESC [)
    if (bytes[1] === 0x5b) {
      return parseCSI(bytes.slice(2), str);
    }

    // SS3 sequences (ESC O)
    if (bytes[1] === 0x4f) {
      return parseSS3(bytes.slice(2), str);
    }

    return new KeyMsg(Key.Escape, false, false, false, str);
  }

  // Control characters
  if (bytes[0] < 0x20) {
    ctrl = true;
    switch (bytes[0]) {
      case 0x00: key = 'space'; break; // Ctrl+Space or Ctrl+@
      case 0x01: key = 'a'; break;
      case 0x02: key = 'b'; break;
      case 0x03: key = 'c'; break;
      case 0x04: key = 'd'; break;
      case 0x05: key = 'e'; break;
      case 0x06: key = 'f'; break;
      case 0x07: key = 'g'; break;
      case 0x08: key = Key.Backspace; ctrl = false; break;
      case 0x09: key = Key.Tab; ctrl = false; break;
      case 0x0a: key = Key.Enter; ctrl = false; break; // LF
      case 0x0b: key = 'k'; break;
      case 0x0c: key = 'l'; break;
      case 0x0d: key = Key.Enter; ctrl = false; break; // CR
      case 0x0e: key = 'n'; break;
      case 0x0f: key = 'o'; break;
      case 0x10: key = 'p'; break;
      case 0x11: key = 'q'; break;
      case 0x12: key = 'r'; break;
      case 0x13: key = 's'; break;
      case 0x14: key = 't'; break;
      case 0x15: key = 'u'; break;
      case 0x16: key = 'v'; break;
      case 0x17: key = 'w'; break;
      case 0x18: key = 'x'; break;
      case 0x19: key = 'y'; break;
      case 0x1a: key = 'z'; break;
      case 0x1b: key = Key.Escape; ctrl = false; break;
      case 0x1c: key = '\\'; break;
      case 0x1d: key = ']'; break;
      case 0x1e: key = '6'; break;
      case 0x1f: key = '/'; break;
      default: key = String.fromCharCode(bytes[0] + 0x40).toLowerCase();
    }
    return new KeyMsg(key, ctrl, alt, shift, str);
  }

  // Space
  if (bytes[0] === 0x20) {
    return new KeyMsg(Key.Space, false, false, false, str);
  }

  // Delete
  if (bytes[0] === 0x7f) {
    return new KeyMsg(Key.Backspace, false, false, false, str);
  }

  // Regular printable character
  if (bytes[0] >= 0x20 && bytes[0] < 0x7f) {
    const char = String.fromCharCode(bytes[0]);
    shift = char !== char.toLowerCase() && char === char.toUpperCase();
    return new KeyMsg(char.toLowerCase(), false, false, shift, str);
  }

  // UTF-8 character
  return new KeyMsg(str, false, false, false, str);
}

/**
 * Parse CSI (Control Sequence Introducer) sequences
 */
function parseCSI(bytes: Buffer, sequence: string): KeyMsg {
  const str = bytes.toString('utf8');

  // Arrow keys
  if (str === 'A') return new KeyMsg(Key.Up, false, false, false, sequence);
  if (str === 'B') return new KeyMsg(Key.Down, false, false, false, sequence);
  if (str === 'C') return new KeyMsg(Key.Right, false, false, false, sequence);
  if (str === 'D') return new KeyMsg(Key.Left, false, false, false, sequence);
  if (str === 'H') return new KeyMsg(Key.Home, false, false, false, sequence);
  if (str === 'F') return new KeyMsg(Key.End, false, false, false, sequence);

  // With modifiers (e.g., "1;5A" for Ctrl+Up)
  const match = str.match(/^(\d+)?(?:;(\d+))?([A-Z~])$/);
  if (match) {
    const param1 = match[1] ? parseInt(match[1], 10) : 1;
    const modifier = match[2] ? parseInt(match[2], 10) : 1;
    const final = match[3];

    const ctrl = (modifier - 1) & 4;
    const alt = (modifier - 1) & 2;
    const shift = (modifier - 1) & 1;

    let key = '';
    switch (final) {
      case 'A': key = Key.Up; break;
      case 'B': key = Key.Down; break;
      case 'C': key = Key.Right; break;
      case 'D': key = Key.Left; break;
      case 'H': key = Key.Home; break;
      case 'F': key = Key.End; break;
      case '~':
        switch (param1) {
          case 1: key = Key.Home; break;
          case 2: key = Key.Insert; break;
          case 3: key = Key.Delete; break;
          case 4: key = Key.End; break;
          case 5: key = Key.PageUp; break;
          case 6: key = Key.PageDown; break;
          case 15: key = Key.F5; break;
          case 17: key = Key.F6; break;
          case 18: key = Key.F7; break;
          case 19: key = Key.F8; break;
          case 20: key = Key.F9; break;
          case 21: key = Key.F10; break;
          case 23: key = Key.F11; break;
          case 24: key = Key.F12; break;
          default: key = `unknown-${param1}`;
        }
        break;
      default:
        key = `unknown-${final}`;
    }

    return new KeyMsg(key, !!ctrl, !!alt, !!shift, sequence);
  }

  // Function keys (F1-F4 via CSI)
  if (str.match(/^\d+P$/)) return new KeyMsg(Key.F1, false, false, false, sequence);
  if (str.match(/^\d+Q$/)) return new KeyMsg(Key.F2, false, false, false, sequence);
  if (str.match(/^\d+R$/)) return new KeyMsg(Key.F3, false, false, false, sequence);
  if (str.match(/^\d+S$/)) return new KeyMsg(Key.F4, false, false, false, sequence);

  return new KeyMsg(`csi-${str}`, false, false, false, sequence);
}

/**
 * Parse SS3 (Single Shift 3) sequences
 */
function parseSS3(bytes: Buffer, sequence: string): KeyMsg {
  if (bytes.length === 0) {
    return new KeyMsg('unknown', false, false, false, sequence);
  }

  const char = String.fromCharCode(bytes[0]);

  switch (char) {
    case 'A': return new KeyMsg(Key.Up, false, false, false, sequence);
    case 'B': return new KeyMsg(Key.Down, false, false, false, sequence);
    case 'C': return new KeyMsg(Key.Right, false, false, false, sequence);
    case 'D': return new KeyMsg(Key.Left, false, false, false, sequence);
    case 'H': return new KeyMsg(Key.Home, false, false, false, sequence);
    case 'F': return new KeyMsg(Key.End, false, false, false, sequence);
    case 'P': return new KeyMsg(Key.F1, false, false, false, sequence);
    case 'Q': return new KeyMsg(Key.F2, false, false, false, sequence);
    case 'R': return new KeyMsg(Key.F3, false, false, false, sequence);
    case 'S': return new KeyMsg(Key.F4, false, false, false, sequence);
    default:
      return new KeyMsg(`ss3-${char}`, false, false, false, sequence);
  }
}

/**
 * Create a key matching function
 */
export function matches(key: KeyMsg, target: string, modifiers?: { ctrl?: boolean; alt?: boolean; shift?: boolean }): boolean {
  if (key.key !== target.toLowerCase()) return false;
  if (modifiers?.ctrl !== undefined && key.ctrl !== modifiers.ctrl) return false;
  if (modifiers?.alt !== undefined && key.alt !== modifiers.alt) return false;
  if (modifiers?.shift !== undefined && key.shift !== modifiers.shift) return false;
  return true;
}
