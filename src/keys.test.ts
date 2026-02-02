import { describe, it, expect } from 'vitest';
import { Key, parseKey, matches } from './keys';
import { KeyMsg } from './messages';

describe('Key constants', () => {
  it('should have control key names', () => {
    expect(Key.Enter).toBe('enter');
    expect(Key.Tab).toBe('tab');
    expect(Key.Backspace).toBe('backspace');
    expect(Key.Escape).toBe('escape');
    expect(Key.Space).toBe('space');
    expect(Key.Delete).toBe('delete');
  });

  it('should have arrow key names', () => {
    expect(Key.Up).toBe('up');
    expect(Key.Down).toBe('down');
    expect(Key.Left).toBe('left');
    expect(Key.Right).toBe('right');
  });

  it('should have navigation key names', () => {
    expect(Key.Home).toBe('home');
    expect(Key.End).toBe('end');
    expect(Key.PageUp).toBe('pageup');
    expect(Key.PageDown).toBe('pagedown');
    expect(Key.Insert).toBe('insert');
  });

  it('should have function key names', () => {
    expect(Key.F1).toBe('f1');
    expect(Key.F12).toBe('f12');
  });
});

describe('parseKey', () => {
  describe('regular characters', () => {
    it('should parse lowercase letters', () => {
      const result = parseKey('a');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('a');
      expect(result!.ctrl).toBe(false);
      expect(result!.alt).toBe(false);
      expect(result!.shift).toBe(false);
    });

    it('should parse uppercase letters with shift', () => {
      const result = parseKey('A');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('a');
      expect(result!.shift).toBe(true);
    });

    it('should parse numbers', () => {
      const result = parseKey('5');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('5');
    });

    it('should parse space', () => {
      const result = parseKey(' ');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('space');
    });
  });

  describe('control characters', () => {
    it('should parse Ctrl+C', () => {
      const result = parseKey(Buffer.from([0x03]));
      expect(result).not.toBeNull();
      expect(result!.key).toBe('c');
      expect(result!.ctrl).toBe(true);
    });

    it('should parse Ctrl+A', () => {
      const result = parseKey(Buffer.from([0x01]));
      expect(result).not.toBeNull();
      expect(result!.key).toBe('a');
      expect(result!.ctrl).toBe(true);
    });

    it('should parse Enter (CR)', () => {
      const result = parseKey(Buffer.from([0x0d]));
      expect(result).not.toBeNull();
      expect(result!.key).toBe('enter');
      expect(result!.ctrl).toBe(false);
    });

    it('should parse Enter (LF)', () => {
      const result = parseKey(Buffer.from([0x0a]));
      expect(result).not.toBeNull();
      expect(result!.key).toBe('enter');
    });

    it('should parse Tab', () => {
      const result = parseKey(Buffer.from([0x09]));
      expect(result).not.toBeNull();
      expect(result!.key).toBe('tab');
    });

    it('should parse Backspace (0x08)', () => {
      const result = parseKey(Buffer.from([0x08]));
      expect(result).not.toBeNull();
      expect(result!.key).toBe('backspace');
    });

    it('should parse Backspace/Delete (0x7f)', () => {
      const result = parseKey(Buffer.from([0x7f]));
      expect(result).not.toBeNull();
      expect(result!.key).toBe('backspace');
    });
  });

  describe('escape sequences', () => {
    it('should parse Escape alone', () => {
      const result = parseKey(Buffer.from([0x1b]));
      expect(result).not.toBeNull();
      expect(result!.key).toBe('escape');
    });

    it('should parse Alt+letter', () => {
      const result = parseKey(Buffer.from([0x1b, 0x61])); // ESC + 'a'
      expect(result).not.toBeNull();
      expect(result!.key).toBe('a');
      expect(result!.alt).toBe(true);
    });

    it('should parse Alt+uppercase letter', () => {
      const result = parseKey(Buffer.from([0x1b, 0x41])); // ESC + 'A'
      expect(result).not.toBeNull();
      expect(result!.key).toBe('a');
      expect(result!.alt).toBe(true);
      expect(result!.shift).toBe(true);
    });
  });

  describe('CSI sequences (arrow keys and navigation)', () => {
    it('should parse Up arrow', () => {
      const result = parseKey('\x1b[A');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('up');
    });

    it('should parse Down arrow', () => {
      const result = parseKey('\x1b[B');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('down');
    });

    it('should parse Right arrow', () => {
      const result = parseKey('\x1b[C');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('right');
    });

    it('should parse Left arrow', () => {
      const result = parseKey('\x1b[D');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('left');
    });

    it('should parse Home', () => {
      const result = parseKey('\x1b[H');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('home');
    });

    it('should parse End', () => {
      const result = parseKey('\x1b[F');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('end');
    });

    it('should parse Insert', () => {
      const result = parseKey('\x1b[2~');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('insert');
    });

    it('should parse Delete', () => {
      const result = parseKey('\x1b[3~');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('delete');
    });

    it('should parse PageUp', () => {
      const result = parseKey('\x1b[5~');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('pageup');
    });

    it('should parse PageDown', () => {
      const result = parseKey('\x1b[6~');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('pagedown');
    });
  });

  describe('CSI sequences with modifiers', () => {
    it('should parse Ctrl+Up', () => {
      const result = parseKey('\x1b[1;5A');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('up');
      expect(result!.ctrl).toBe(true);
    });

    it('should parse Shift+Down', () => {
      const result = parseKey('\x1b[1;2B');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('down');
      expect(result!.shift).toBe(true);
    });

    it('should parse Alt+Right', () => {
      const result = parseKey('\x1b[1;3C');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('right');
      expect(result!.alt).toBe(true);
    });

    it('should parse Ctrl+Alt+Left', () => {
      const result = parseKey('\x1b[1;7D');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('left');
      expect(result!.ctrl).toBe(true);
      expect(result!.alt).toBe(true);
    });
  });

  describe('SS3 sequences (function keys)', () => {
    it('should parse F1 via SS3', () => {
      const result = parseKey('\x1bOP');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('f1');
    });

    it('should parse F2 via SS3', () => {
      const result = parseKey('\x1bOQ');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('f2');
    });

    it('should parse F3 via SS3', () => {
      const result = parseKey('\x1bOR');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('f3');
    });

    it('should parse F4 via SS3', () => {
      const result = parseKey('\x1bOS');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('f4');
    });

    it('should parse arrow keys via SS3', () => {
      expect(parseKey('\x1bOA')!.key).toBe('up');
      expect(parseKey('\x1bOB')!.key).toBe('down');
      expect(parseKey('\x1bOC')!.key).toBe('right');
      expect(parseKey('\x1bOD')!.key).toBe('left');
    });
  });

  describe('function keys via CSI', () => {
    it('should parse F5', () => {
      const result = parseKey('\x1b[15~');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('f5');
    });

    it('should parse F6', () => {
      const result = parseKey('\x1b[17~');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('f6');
    });

    it('should parse F12', () => {
      const result = parseKey('\x1b[24~');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('f12');
    });
  });

  describe('edge cases', () => {
    it('should return null for empty input', () => {
      const result = parseKey(Buffer.from([]));
      expect(result).toBeNull();
    });

    it('should handle UTF-8 characters', () => {
      const result = parseKey('日');
      expect(result).not.toBeNull();
      expect(result!.key).toBe('日');
    });
  });
});

describe('matches', () => {
  it('should match by key name', () => {
    const key = new KeyMsg('enter');
    expect(matches(key, 'enter')).toBe(true);
    expect(matches(key, 'escape')).toBe(false);
  });

  it('should be case insensitive', () => {
    const key = new KeyMsg('a');
    expect(matches(key, 'A')).toBe(true);
    expect(matches(key, 'a')).toBe(true);
  });

  it('should match with ctrl modifier', () => {
    const key = new KeyMsg('c', true, false, false);
    expect(matches(key, 'c', { ctrl: true })).toBe(true);
    expect(matches(key, 'c', { ctrl: false })).toBe(false);
    expect(matches(key, 'c')).toBe(true); // Without specifying modifier
  });

  it('should match with alt modifier', () => {
    const key = new KeyMsg('x', false, true, false);
    expect(matches(key, 'x', { alt: true })).toBe(true);
    expect(matches(key, 'x', { alt: false })).toBe(false);
  });

  it('should match with shift modifier', () => {
    const key = new KeyMsg('a', false, false, true);
    expect(matches(key, 'a', { shift: true })).toBe(true);
    expect(matches(key, 'a', { shift: false })).toBe(false);
  });

  it('should match with multiple modifiers', () => {
    const key = new KeyMsg('s', true, true, false);
    expect(matches(key, 's', { ctrl: true, alt: true })).toBe(true);
    expect(matches(key, 's', { ctrl: true, alt: false })).toBe(false);
    expect(matches(key, 's', { ctrl: true, shift: false })).toBe(true);
  });
});
