/**
 * Program - the main TUI runtime
 */

import * as readline from 'readline';
import { EventEmitter } from 'events';
import { Model, Cmd, Msg, ProgramOptions, batch } from './types';
import { QuitMsg, KeyMsg, WindowSizeMsg, isQuitMsg, FocusMsg, PasteMsg } from './messages';
import { parseKey } from './keys';

// ANSI sequences
const CSI = '\x1b[';
const HIDE_CURSOR = `${CSI}?25l`;
const SHOW_CURSOR = `${CSI}?25h`;
const ALT_SCREEN_ON = `${CSI}?1049h`;
const ALT_SCREEN_OFF = `${CSI}?1049l`;
const CLEAR_SCREEN = `${CSI}2J${CSI}H`;
const ENABLE_MOUSE = `${CSI}?1000h${CSI}?1003h${CSI}?1006h`;
const DISABLE_MOUSE = `${CSI}?1000l${CSI}?1003l${CSI}?1006l`;
const ENABLE_BRACKETED_PASTE = `${CSI}?2004h`;
const DISABLE_BRACKETED_PASTE = `${CSI}?2004l`;
const ENABLE_FOCUS = `${CSI}?1004h`;
const DISABLE_FOCUS = `${CSI}?1004l`;

/**
 * Program state
 */
type ProgramState = 'idle' | 'running' | 'stopped';

/**
 * The main Program class that runs the TUI application
 */
export class Program<M extends Msg = Msg> extends EventEmitter {
  private model: Model<M>;
  private state: ProgramState = 'idle';
  private input: NodeJS.ReadStream;
  private output: NodeJS.WriteStream;
  private options: Required<ProgramOptions>;
  private lastView: string = '';
  private rawMode: boolean = false;
  private pendingCommands: Cmd<M>[] = [];
  private rl: readline.Interface | null = null;

  constructor(model: Model<M>, options: ProgramOptions = {}) {
    super();
    this.model = model;
    this.input = options.input ?? process.stdin;
    this.output = options.output ?? process.stdout;
    this.options = {
      altScreen: options.altScreen ?? false,
      mouse: options.mouse ?? false,
      bracketedPaste: options.bracketedPaste ?? true,
      reportFocus: options.reportFocus ?? false,
      input: this.input,
      output: this.output,
      fps: options.fps ?? 60,
      title: options.title ?? '',
    };
  }

  /**
   * Run the program
   */
  async run(): Promise<Model<M>> {
    if (this.state !== 'idle') {
      throw new Error('Program already running or stopped');
    }

    this.state = 'running';

    // Setup quit promise before anything else to avoid race conditions
    const quitPromise = this.waitForQuit();

    try {
      // Setup terminal
      this.setupTerminal();

      // Initialize model
      const initCmd = this.model.init();
      if (initCmd) {
        this.pendingCommands.push(initCmd);
      }

      // Initial render
      this.render();

      // Process initial commands
      await this.processCommands();

      // Setup input handling
      this.setupInput();

      // Main loop - wait for quit
      await quitPromise;

      return this.model;
    } finally {
      // Cleanup
      this.cleanup();
      this.state = 'stopped';
    }
  }

  /**
   * Send a message to the program
   */
  send(msg: M): void {
    if (this.state !== 'running') return;
    this.handleMessage(msg);
  }

  /**
   * Stop the program
   */
  quit(): void {
    this.send(new QuitMsg() as unknown as M);
  }

  /**
   * Get the current model
   */
  getModel(): Model<M> {
    return this.model;
  }

  private setupTerminal(): void {
    // Enable raw mode
    if (this.input.isTTY) {
      this.input.setRawMode(true);
      this.rawMode = true;
    }

    // Set title
    if (this.options.title) {
      this.output.write(`\x1b]0;${this.options.title}\x07`);
    }

    // Alt screen
    if (this.options.altScreen) {
      this.output.write(ALT_SCREEN_ON);
      this.output.write(CLEAR_SCREEN);
    }

    // Hide cursor
    this.output.write(HIDE_CURSOR);

    // Mouse support
    if (this.options.mouse) {
      this.output.write(ENABLE_MOUSE);
    }

    // Bracketed paste
    if (this.options.bracketedPaste) {
      this.output.write(ENABLE_BRACKETED_PASTE);
    }

    // Focus reporting
    if (this.options.reportFocus) {
      this.output.write(ENABLE_FOCUS);
    }
  }

  private cleanup(): void {
    // Restore cursor
    this.output.write(SHOW_CURSOR);

    // Disable mouse
    if (this.options.mouse) {
      this.output.write(DISABLE_MOUSE);
    }

    // Disable bracketed paste
    if (this.options.bracketedPaste) {
      this.output.write(DISABLE_BRACKETED_PASTE);
    }

    // Disable focus reporting
    if (this.options.reportFocus) {
      this.output.write(DISABLE_FOCUS);
    }

    // Disable alt screen
    if (this.options.altScreen) {
      this.output.write(ALT_SCREEN_OFF);
    }

    // Restore raw mode
    if (this.rawMode && this.input.isTTY) {
      this.input.setRawMode(false);
    }

    // Close readline
    if (this.rl) {
      this.rl.close();
    }

    // Remove listeners
    this.input.removeAllListeners('data');
    this.output.removeAllListeners('resize');
  }

  private setupInput(): void {
    // Handle resize
    this.output.on('resize', () => {
      const [width, height] = this.output.getWindowSize?.() || [80, 24];
      this.send(new WindowSizeMsg(width, height) as unknown as M);
    });

    // Setup readline for key events
    this.rl = readline.createInterface({
      input: this.input,
      escapeCodeTimeout: 50,
    });

    readline.emitKeypressEvents(this.input, this.rl);

    // Handle key input
    this.input.on('data', (data: Buffer) => {
      const str = data.toString('utf8');

      // Check for bracketed paste
      if (str.startsWith('\x1b[200~')) {
        const end = str.indexOf('\x1b[201~');
        if (end !== -1) {
          const pastedText = str.slice(6, end);
          this.send(new PasteMsg(pastedText) as unknown as M);
          return;
        }
      }

      // Check for focus events
      if (str === '\x1b[I') {
        this.send(new FocusMsg(true) as unknown as M);
        return;
      }
      if (str === '\x1b[O') {
        this.send(new FocusMsg(false) as unknown as M);
        return;
      }

      // Parse as key
      const keyMsg = parseKey(data);
      if (keyMsg) {
        this.send(keyMsg as unknown as M);
      }
    });
  }

  private async handleMessage(msg: M): Promise<void> {
    // Check for quit
    if (isQuitMsg(msg)) {
      this.emit('quit');
      return;
    }

    // Update model
    const [newModel, cmd] = this.model.update(msg);
    this.model = newModel;

    // Queue command
    if (cmd) {
      this.pendingCommands.push(cmd);
    }

    // Render
    this.render();

    // Process commands
    await this.processCommands();
  }

  private async processCommands(): Promise<void> {
    while (this.pendingCommands.length > 0 && this.state === 'running') {
      const cmd = this.pendingCommands.shift();
      if (!cmd) continue;

      try {
        const result = cmd();
        const msg = result instanceof Promise ? await result : result;
        if (msg != null) {
          await this.handleMessage(msg as M);
        }
      } catch (err) {
        this.emit('error', err);
      }
    }
  }

  private render(): void {
    const view = this.model.view();

    // Simple diff - only render if view changed
    if (view === this.lastView) return;
    this.lastView = view;

    // Move to home and clear
    this.output.write(`${CSI}H`);

    // Write view
    this.output.write(view);

    // Clear to end of screen
    this.output.write(`${CSI}J`);
  }

  private waitForQuit(): Promise<void> {
    return new Promise<void>((resolve) => {
      this.once('quit', resolve);
    });
  }
}

/**
 * Create and run a program
 */
export function run<M extends Msg>(
  model: Model<M>,
  options?: ProgramOptions
): Promise<Model<M>> {
  const program = new Program(model, options);
  return program.run();
}

/**
 * Create a program without running it
 */
export function create<M extends Msg>(
  model: Model<M>,
  options?: ProgramOptions
): Program<M> {
  return new Program(model, options);
}
