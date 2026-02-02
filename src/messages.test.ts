import { describe, it, expect } from 'vitest';
import {
  QuitMsg,
  KeyMsg,
  WindowSizeMsg,
  FocusMsg,
  MouseMsg,
  PasteMsg,
  TickMsg,
  ErrorMsg,
  CustomMsg,
  isQuitMsg,
  isKeyMsg,
  isWindowSizeMsg,
  isMouseMsg,
  isFocusMsg,
  isPasteMsg,
  isTickMsg,
  isErrorMsg,
  isCustomMsg,
} from './messages';

describe('QuitMsg', () => {
  it('should have type "quit"', () => {
    const msg = new QuitMsg();
    expect(msg.type).toBe('quit');
  });

  it('should be recognized by isQuitMsg', () => {
    const msg = new QuitMsg();
    expect(isQuitMsg(msg)).toBe(true);
    expect(isQuitMsg({})).toBe(false);
    expect(isQuitMsg(null)).toBe(false);
  });
});

describe('KeyMsg', () => {
  it('should store key and modifiers', () => {
    const msg = new KeyMsg('a', true, false, true, '\x01');
    expect(msg.type).toBe('key');
    expect(msg.key).toBe('a');
    expect(msg.ctrl).toBe(true);
    expect(msg.alt).toBe(false);
    expect(msg.shift).toBe(true);
    expect(msg.sequence).toBe('\x01');
  });

  it('should have default values for modifiers', () => {
    const msg = new KeyMsg('b');
    expect(msg.ctrl).toBe(false);
    expect(msg.alt).toBe(false);
    expect(msg.shift).toBe(false);
    expect(msg.sequence).toBe('');
  });

  it('should check key with is()', () => {
    const msg = new KeyMsg('enter');
    expect(msg.is('enter')).toBe(true);
    expect(msg.is('escape')).toBe(false);
  });

  it('should check ctrl+key with isCtrl()', () => {
    const msg = new KeyMsg('c', true, false, false);
    expect(msg.isCtrl('c')).toBe(true);
    expect(msg.isCtrl('d')).toBe(false);

    const noCtrl = new KeyMsg('c', false, false, false);
    expect(noCtrl.isCtrl('c')).toBe(false);
  });

  it('should check alt+key with isAlt()', () => {
    const msg = new KeyMsg('x', false, true, false);
    expect(msg.isAlt('x')).toBe(true);
    expect(msg.isAlt('y')).toBe(false);

    const noAlt = new KeyMsg('x', false, false, false);
    expect(noAlt.isAlt('x')).toBe(false);
  });

  it('should be recognized by isKeyMsg', () => {
    const msg = new KeyMsg('a');
    expect(isKeyMsg(msg)).toBe(true);
    expect(isKeyMsg({})).toBe(false);
  });
});

describe('WindowSizeMsg', () => {
  it('should store width and height', () => {
    const msg = new WindowSizeMsg(80, 24);
    expect(msg.type).toBe('windowSize');
    expect(msg.width).toBe(80);
    expect(msg.height).toBe(24);
  });

  it('should be recognized by isWindowSizeMsg', () => {
    const msg = new WindowSizeMsg(100, 50);
    expect(isWindowSizeMsg(msg)).toBe(true);
    expect(isWindowSizeMsg({})).toBe(false);
  });
});

describe('FocusMsg', () => {
  it('should store focused state', () => {
    const focused = new FocusMsg(true);
    expect(focused.type).toBe('focus');
    expect(focused.focused).toBe(true);

    const unfocused = new FocusMsg(false);
    expect(unfocused.focused).toBe(false);
  });

  it('should be recognized by isFocusMsg', () => {
    const msg = new FocusMsg(true);
    expect(isFocusMsg(msg)).toBe(true);
    expect(isFocusMsg({})).toBe(false);
  });
});

describe('MouseMsg', () => {
  it('should store mouse event data', () => {
    const msg = new MouseMsg(10, 20, 'left', 'press', true, false, true);
    expect(msg.type).toBe('mouse');
    expect(msg.x).toBe(10);
    expect(msg.y).toBe(20);
    expect(msg.button).toBe('left');
    expect(msg.action).toBe('press');
    expect(msg.ctrl).toBe(true);
    expect(msg.alt).toBe(false);
    expect(msg.shift).toBe(true);
  });

  it('should have default values for modifiers', () => {
    const msg = new MouseMsg(0, 0, 'right', 'release');
    expect(msg.ctrl).toBe(false);
    expect(msg.alt).toBe(false);
    expect(msg.shift).toBe(false);
  });

  it('should be recognized by isMouseMsg', () => {
    const msg = new MouseMsg(0, 0, 'left', 'press');
    expect(isMouseMsg(msg)).toBe(true);
    expect(isMouseMsg({})).toBe(false);
  });
});

describe('PasteMsg', () => {
  it('should store pasted text', () => {
    const msg = new PasteMsg('hello world');
    expect(msg.type).toBe('paste');
    expect(msg.text).toBe('hello world');
  });

  it('should be recognized by isPasteMsg', () => {
    const msg = new PasteMsg('test');
    expect(isPasteMsg(msg)).toBe(true);
    expect(isPasteMsg({})).toBe(false);
  });
});

describe('TickMsg', () => {
  it('should store time and optional id', () => {
    const time = new Date();
    const msg = new TickMsg(time, 'timer1');
    expect(msg.type).toBe('tick');
    expect(msg.time).toBe(time);
    expect(msg.id).toBe('timer1');
  });

  it('should have default time if not provided', () => {
    const before = new Date();
    const msg = new TickMsg();
    const after = new Date();

    expect(msg.time.getTime()).toBeGreaterThanOrEqual(before.getTime());
    expect(msg.time.getTime()).toBeLessThanOrEqual(after.getTime());
    expect(msg.id).toBeUndefined();
  });

  it('should be recognized by isTickMsg', () => {
    const msg = new TickMsg();
    expect(isTickMsg(msg)).toBe(true);
    expect(isTickMsg({})).toBe(false);
  });
});

describe('ErrorMsg', () => {
  it('should store error', () => {
    const error = new Error('test error');
    const msg = new ErrorMsg(error);
    expect(msg.type).toBe('error');
    expect(msg.error).toBe(error);
    expect(msg.error.message).toBe('test error');
  });

  it('should be recognized by isErrorMsg', () => {
    const msg = new ErrorMsg(new Error('test'));
    expect(isErrorMsg(msg)).toBe(true);
    expect(isErrorMsg({})).toBe(false);
  });
});

describe('CustomMsg', () => {
  it('should store tag and payload', () => {
    const msg = new CustomMsg('userLoaded', { id: 1, name: 'Test' });
    expect(msg.type).toBe('custom');
    expect(msg.tag).toBe('userLoaded');
    expect(msg.payload).toEqual({ id: 1, name: 'Test' });
  });

  it('should be recognized by isCustomMsg', () => {
    const msg = new CustomMsg('test', 123);
    expect(isCustomMsg(msg)).toBe(true);
    expect(isCustomMsg({})).toBe(false);
  });

  it('should filter by tag with isCustomMsg', () => {
    const msg = new CustomMsg('myTag', 'data');
    expect(isCustomMsg(msg, 'myTag')).toBe(true);
    expect(isCustomMsg(msg, 'otherTag')).toBe(false);
  });

  it('should work with typed payloads', () => {
    interface User {
      id: number;
      name: string;
    }
    const msg = new CustomMsg<User>('user', { id: 1, name: 'Alice' });

    if (isCustomMsg<User>(msg, 'user')) {
      expect(msg.payload.id).toBe(1);
      expect(msg.payload.name).toBe('Alice');
    }
  });
});
