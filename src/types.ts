/**
 * Core types for the TUI framework
 */

/**
 * Msg is any message that can be sent to update the model.
 * Messages are the only way to trigger state changes.
 */
export type Msg = unknown;

/**
 * Cmd is an async operation that returns a message when complete.
 * Commands are used for side effects like I/O, timers, etc.
 * A null/undefined command is a no-op.
 */
export type Cmd<M extends Msg = Msg> = (() => M | Promise<M>) | null | undefined;

/**
 * The Model interface defines the core contract for TUI components.
 * It follows the Elm Architecture pattern: Init -> Update -> View
 */
export interface Model<M extends Msg = Msg> {
  /**
   * Init is called once when the program starts.
   * Returns an optional initial command.
   */
  init(): Cmd<M>;

  /**
   * Update is called when a message is received.
   * Returns the updated model and an optional command.
   */
  update(msg: M): [Model<M>, Cmd<M>];

  /**
   * View renders the current state as a string.
   * Called after every update.
   */
  view(): string;
}

/**
 * Program options for configuring the TUI program
 */
export interface ProgramOptions {
  /** Use alternate screen buffer */
  altScreen?: boolean;
  /** Enable mouse support */
  mouse?: boolean;
  /** Enable bracketed paste mode */
  bracketedPaste?: boolean;
  /** Enable focus reporting */
  reportFocus?: boolean;
  /** Custom input stream */
  input?: NodeJS.ReadStream;
  /** Custom output stream */
  output?: NodeJS.WriteStream;
  /** Frames per second for rendering */
  fps?: number;
  /** Window title */
  title?: string;
}

/**
 * A non-null command function type
 */
type NonNullCmd<M extends Msg> = () => M | Promise<M>;

/**
 * Batch multiple commands into one
 */
export function batch<M extends Msg>(...cmds: (Cmd<M> | null | undefined)[]): Cmd<M> {
  const validCmds: NonNullCmd<M>[] = [];
  for (const cmd of cmds) {
    if (cmd != null) {
      validCmds.push(cmd);
    }
  }
  if (validCmds.length === 0) return null;
  if (validCmds.length === 1) return validCmds[0] as Cmd<M>;

  return async () => {
    const results = await Promise.all(validCmds.map(cmd => {
      const result = cmd();
      return result instanceof Promise ? result : Promise.resolve(result);
    }));
    // Return the first message (batch typically used for side effects)
    return results[0];
  };
}

/**
 * Sequence commands to run one after another
 */
export function sequence<M extends Msg>(...cmds: (Cmd<M> | null | undefined)[]): Cmd<M>[] {
  const validCmds: Cmd<M>[] = [];
  for (const cmd of cmds) {
    if (cmd != null) {
      validCmds.push(cmd);
    }
  }
  return validCmds;
}
