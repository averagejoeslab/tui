import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  quit,
  none,
  tick,
  tickMsg,
  every,
  timeout,
  exec,
  fromPromise,
  send,
  withError,
  map,
  filter,
} from './commands';
import { QuitMsg, TickMsg, CustomMsg, ErrorMsg } from './messages';

describe('quit', () => {
  it('should return a QuitMsg', () => {
    const cmd = quit();
    const result = cmd!();
    expect(result).toBeInstanceOf(QuitMsg);
  });
});

describe('none', () => {
  it('should return null', () => {
    const cmd = none();
    expect(cmd).toBeNull();
  });
});

describe('tick', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should send message after delay', async () => {
    interface TestMsg {
      time: Date;
    }
    const cmd = tick<TestMsg>(1000, (time) => ({ time }));

    const promise = cmd!();
    vi.advanceTimersByTime(1000);

    const result = await promise;
    expect(result.time).toBeInstanceOf(Date);
  });
});

describe('tickMsg', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should send TickMsg after delay', async () => {
    const cmd = tickMsg(500, 'test-tick');

    const promise = cmd!();
    vi.advanceTimersByTime(500);

    const result = await promise;
    expect(result).toBeInstanceOf(TickMsg);
    expect(result.id).toBe('test-tick');
  });

  it('should work without id', async () => {
    const cmd = tickMsg(100);

    const promise = cmd!();
    vi.advanceTimersByTime(100);

    const result = await promise;
    expect(result).toBeInstanceOf(TickMsg);
    expect(result.id).toBeUndefined();
  });
});

describe('every', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should return command and cancel function', () => {
    const [cmd, cancel] = every(1000, (time) => ({ time }));
    expect(typeof cmd).toBe('function');
    expect(typeof cancel).toBe('function');
    cancel(); // Clean up
  });

  it('should send messages at interval', async () => {
    interface TestMsg {
      time: Date;
    }
    const [cmd, cancel] = every<TestMsg>(1000, (time) => ({ time }));

    const promise = cmd!();
    vi.advanceTimersByTime(1000);

    const result = await promise;
    expect(result.time).toBeInstanceOf(Date);

    cancel();
  });
});

describe('timeout', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should send message after timeout', async () => {
    const msg = { type: 'timeout' as const };
    const cmd = timeout(2000, msg);

    const promise = cmd!();
    vi.advanceTimersByTime(2000);

    const result = await promise;
    expect(result).toBe(msg);
  });
});

describe('exec', () => {
  it('should execute async function and map result', async () => {
    interface ResultMsg {
      value: number;
    }
    const cmd = exec<number, ResultMsg>(
      async () => 42,
      (result) => ({ value: result })
    );

    const result = await cmd!();
    expect(result.value).toBe(42);
  });

  it('should handle errors with errorMapper', async () => {
    interface ErrorResult {
      error: string;
    }
    const cmd = exec<number, ErrorResult>(
      async () => {
        throw new Error('test error');
      },
      () => ({ error: '' }),
      (err) => ({ error: err.message })
    );

    const result = await cmd!();
    expect(result.error).toBe('test error');
  });

  it('should throw if no errorMapper and error occurs', async () => {
    const cmd = exec(
      async () => {
        throw new Error('test error');
      },
      () => ({ success: true })
    );

    await expect(cmd!()).rejects.toThrow('test error');
  });
});

describe('fromPromise', () => {
  it('should wrap a promise and map result', async () => {
    interface ResultMsg {
      data: string;
    }
    const promise = Promise.resolve('hello');
    const cmd = fromPromise<string, ResultMsg>(promise, (data) => ({ data }));

    const result = await cmd!();
    expect(result.data).toBe('hello');
  });

  it('should handle rejected promises with errorMapper', async () => {
    interface ErrorResult {
      error: string;
    }
    const promise = Promise.reject(new Error('failed'));
    const cmd = fromPromise<string, ErrorResult>(
      promise,
      () => ({ error: '' }),
      (err) => ({ error: err.message })
    );

    const result = await cmd!();
    expect(result.error).toBe('failed');
  });
});

describe('send', () => {
  it('should send a CustomMsg', () => {
    const cmd = send('action', { value: 123 });
    const result = cmd!();

    expect(result).toBeInstanceOf(CustomMsg);
    expect(result.tag).toBe('action');
    expect(result.payload).toEqual({ value: 123 });
  });
});

describe('withError', () => {
  it('should return null for null command', () => {
    const result = withError(null, () => ({ error: true }));
    expect(result).toBeNull();
  });

  it('should pass through successful command', async () => {
    const cmd = () => ({ success: true });
    const wrapped = withError(cmd, () => ({ error: true }));

    const result = await wrapped!();
    expect(result).toEqual({ success: true });
  });

  it('should catch errors and call handler', async () => {
    const cmd = () => {
      throw new Error('oops');
    };
    const wrapped = withError(cmd, (err) => ({ error: err.message }));

    const result = await wrapped!();
    expect(result).toEqual({ error: 'oops' });
  });

  it('should handle async errors', async () => {
    const cmd = async () => {
      throw new Error('async oops');
    };
    const wrapped = withError(cmd, (err) => ({ error: err.message }));

    const result = await wrapped!();
    expect(result).toEqual({ error: 'async oops' });
  });
});

describe('map', () => {
  it('should return null for null command', () => {
    const result = map(null, () => ({ mapped: true }));
    expect(result).toBeNull();
  });

  it('should map synchronous command result', async () => {
    const cmd = () => ({ value: 10 });
    const mapped = map(cmd, (msg) => ({ doubled: msg.value * 2 }));

    const result = await mapped!();
    expect(result).toEqual({ doubled: 20 });
  });

  it('should map async command result', async () => {
    const cmd = async () => ({ value: 5 });
    const mapped = map(cmd, (msg) => ({ squared: msg.value ** 2 }));

    const result = await mapped!();
    expect(result).toEqual({ squared: 25 });
  });
});

describe('filter', () => {
  it('should return null for null command', () => {
    const fallback = { fallback: true };
    const result = filter(null, () => true, fallback);
    expect(result).toBeNull();
  });

  it('should pass through when predicate is true', async () => {
    const cmd = () => ({ value: 10 });
    const fallback = { value: 0 };
    const filtered = filter(cmd, (msg) => msg.value > 5, fallback);

    const result = await filtered!();
    expect(result).toEqual({ value: 10 });
  });

  it('should return fallback when predicate is false', async () => {
    const cmd = () => ({ value: 2 });
    const fallback = { value: 0 };
    const filtered = filter(cmd, (msg) => msg.value > 5, fallback);

    const result = await filtered!();
    expect(result).toEqual({ value: 0 });
  });
});
