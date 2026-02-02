/**
 * Built-in commands for common operations
 */

import { Cmd, Msg } from './types';
import { QuitMsg, TickMsg, CustomMsg, ErrorMsg } from './messages';

/**
 * Command to quit the program
 */
export function quit(): Cmd<QuitMsg> {
  return () => new QuitMsg();
}

/**
 * Command to do nothing
 */
export function none(): Cmd<never> {
  return null;
}

/**
 * Command that sends a message after a delay
 */
export function tick<M extends Msg>(
  duration: number,
  fn: (time: Date) => M
): Cmd<M> {
  return () => new Promise<M>((resolve) => {
    setTimeout(() => {
      resolve(fn(new Date()));
    }, duration);
  });
}

/**
 * Command that sends a TickMsg after a delay
 */
export function tickMsg(duration: number, id?: string): Cmd<TickMsg> {
  return tick(duration, (time) => new TickMsg(time, id));
}

/**
 * Command that repeats at an interval
 * Returns a tuple of [command, cancel function]
 */
export function every<M extends Msg>(
  interval: number,
  fn: (time: Date) => M
): [Cmd<M>, () => void] {
  let timer: ReturnType<typeof setInterval> | null = null;
  let resolver: ((msg: M) => void) | null = null;

  const cmd: Cmd<M> = () => new Promise<M>((resolve) => {
    resolver = resolve;
    timer = setInterval(() => {
      if (resolver) {
        resolver(fn(new Date()));
      }
    }, interval);
  });

  const cancel = () => {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  };

  return [cmd, cancel];
}

/**
 * Command that runs after a timeout (one-shot)
 */
export function timeout<M extends Msg>(duration: number, msg: M): Cmd<M> {
  return () => new Promise<M>((resolve) => {
    setTimeout(() => resolve(msg), duration);
  });
}

/**
 * Command that executes an async function and maps the result
 */
export function exec<T, M extends Msg>(
  fn: () => Promise<T>,
  mapper: (result: T) => M,
  errorMapper?: (error: Error) => M
): Cmd<M> {
  return async () => {
    try {
      const result = await fn();
      return mapper(result);
    } catch (err) {
      if (errorMapper) {
        return errorMapper(err instanceof Error ? err : new Error(String(err)));
      }
      throw err;
    }
  };
}

/**
 * Command that wraps a promise
 */
export function fromPromise<T, M extends Msg>(
  promise: Promise<T>,
  mapper: (result: T) => M,
  errorMapper?: (error: Error) => M
): Cmd<M> {
  return async () => {
    try {
      const result = await promise;
      return mapper(result);
    } catch (err) {
      if (errorMapper) {
        return errorMapper(err instanceof Error ? err : new Error(String(err)));
      }
      throw err;
    }
  };
}

/**
 * Command that sends a custom message
 */
export function send<T>(tag: string, payload: T): Cmd<CustomMsg<T>> {
  return () => new CustomMsg(tag, payload);
}

/**
 * Command that handles errors from another command
 */
export function withError<M extends Msg>(
  cmd: Cmd<M>,
  errorHandler: (error: Error) => M
): Cmd<M> {
  if (!cmd) return null;

  return async () => {
    try {
      const result = cmd();
      return result instanceof Promise ? await result : result;
    } catch (err) {
      return errorHandler(err instanceof Error ? err : new Error(String(err)));
    }
  };
}

/**
 * Map a command's message to a different type
 */
export function map<A extends Msg, B extends Msg>(
  cmd: Cmd<A>,
  fn: (msg: A) => B
): Cmd<B> {
  if (!cmd) return null;

  return async () => {
    const result = cmd();
    const msg = result instanceof Promise ? await result : result;
    return fn(msg);
  };
}

/**
 * Filter a command's message
 */
export function filter<M extends Msg>(
  cmd: Cmd<M>,
  predicate: (msg: M) => boolean,
  fallback: M
): Cmd<M> {
  if (!cmd) return null;

  return async () => {
    const result = cmd();
    const msg = result instanceof Promise ? await result : result;
    return predicate(msg) ? msg : fallback;
  };
}

/**
 * Command that reads from clipboard (if supported)
 */
export function readClipboard<M extends Msg>(
  mapper: (text: string) => M,
  errorMapper?: (error: Error) => M
): Cmd<M> {
  return async () => {
    try {
      // Note: This requires Node.js clipboard access or external library
      // For now, we'll throw an error as a placeholder
      throw new Error('Clipboard access not implemented');
    } catch (err) {
      if (errorMapper) {
        return errorMapper(err instanceof Error ? err : new Error(String(err)));
      }
      throw err;
    }
  };
}

/**
 * Command that writes to clipboard (if supported)
 */
export function writeClipboard<M extends Msg>(
  text: string,
  successMsg: M,
  errorMapper?: (error: Error) => M
): Cmd<M> {
  return async () => {
    try {
      // Note: This requires Node.js clipboard access or external library
      // For now, we'll throw an error as a placeholder
      throw new Error('Clipboard access not implemented');
    } catch (err) {
      if (errorMapper) {
        return errorMapper(err instanceof Error ? err : new Error(String(err)));
      }
      throw err;
    }
  };
}

/**
 * Set the window title
 */
export function setTitle(title: string): Cmd<never> {
  return () => {
    process.stdout.write(`\x1b]0;${title}\x07`);
    return null as never;
  };
}

/**
 * Print to stderr (for debugging)
 */
export function log(message: string): Cmd<never> {
  return () => {
    process.stderr.write(message + '\n');
    return null as never;
  };
}
