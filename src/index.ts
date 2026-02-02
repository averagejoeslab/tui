/**
 * @puppuccino/tui - Terminal UI framework using the Elm Architecture
 *
 * A TypeScript terminal UI framework that brings the Elm Architecture to the terminal.
 * Build interactive terminal applications with a clean, functional architecture.
 */

// Core types
export type { Msg, Cmd, Model, ProgramOptions } from './types';
export { batch, sequence } from './types';

// Program runtime
export { Program, run, create } from './program';

// Built-in messages
export {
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

// Built-in commands
export {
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
  readClipboard,
  writeClipboard,
  setTitle,
  log,
} from './commands';

// Key handling
export { Key, parseKey, matches } from './keys';
