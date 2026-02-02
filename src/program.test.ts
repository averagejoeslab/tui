import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Program, create, run } from './program';
import { batch } from './types';
import type { Model, Cmd, Msg } from './types';
import { QuitMsg, KeyMsg } from './messages';
import { PassThrough } from 'stream';

// Test message types
interface CounterMsg {
  type: 'increment' | 'decrement';
}

// Simple test model
class Counter implements Model<CounterMsg | QuitMsg | KeyMsg> {
  constructor(private count: number = 0) {}

  init(): Cmd<CounterMsg | QuitMsg | KeyMsg> {
    return null;
  }

  update(msg: CounterMsg | QuitMsg | KeyMsg): [Model<CounterMsg | QuitMsg | KeyMsg>, Cmd<CounterMsg | QuitMsg | KeyMsg>] {
    if (msg instanceof QuitMsg || msg instanceof KeyMsg) {
      return [this, null];
    }

    switch (msg.type) {
      case 'increment':
        return [new Counter(this.count + 1), null];
      case 'decrement':
        return [new Counter(this.count - 1), null];
    }
  }

  view(): string {
    return `Count: ${this.count}`;
  }

  getCount(): number {
    return this.count;
  }
}

// Model that quits immediately
class QuickQuit implements Model<QuitMsg> {
  init(): Cmd<QuitMsg> {
    return () => new QuitMsg();
  }

  update(): [Model<QuitMsg>, Cmd<QuitMsg>] {
    return [this, null];
  }

  view(): string {
    return 'Quick quit';
  }
}

// Model with init command
class WithInitCmd implements Model<{ type: 'loaded' } | QuitMsg> {
  loaded = false;

  init(): Cmd<{ type: 'loaded' } | QuitMsg> {
    return async () => ({ type: 'loaded' as const });
  }

  update(msg: { type: 'loaded' } | QuitMsg): [Model<{ type: 'loaded' } | QuitMsg>, Cmd<{ type: 'loaded' } | QuitMsg>] {
    if (msg instanceof QuitMsg) {
      return [this, null];
    }
    if (msg.type === 'loaded') {
      const newModel = new WithInitCmd();
      newModel.loaded = true;
      return [newModel, () => new QuitMsg()];
    }
    return [this, null];
  }

  view(): string {
    return this.loaded ? 'Loaded!' : 'Loading...';
  }
}

describe('Program', () => {
  let mockInput: PassThrough;
  let mockOutput: PassThrough;
  let outputData: string;

  beforeEach(() => {
    mockInput = new PassThrough() as unknown as PassThrough;
    mockOutput = new PassThrough() as unknown as PassThrough;
    outputData = '';

    // Capture output
    mockOutput.on('data', (chunk: Buffer) => {
      outputData += chunk.toString();
    });

    // Mock isTTY to avoid raw mode issues
    (mockInput as unknown as NodeJS.ReadStream).isTTY = false;
    (mockOutput as unknown as NodeJS.WriteStream).isTTY = false;
  });

  afterEach(() => {
    mockInput.destroy();
    mockOutput.destroy();
  });

  describe('create', () => {
    it('should create a program without running it', () => {
      const model = new Counter();
      const program = create(model, {
        input: mockInput as unknown as NodeJS.ReadStream,
        output: mockOutput as unknown as NodeJS.WriteStream,
      });

      expect(program).toBeInstanceOf(Program);
      expect(program.getModel()).toBe(model);
    });
  });

  describe('getModel', () => {
    it('should return the current model', () => {
      const model = new Counter(42);
      const program = create(model, {
        input: mockInput as unknown as NodeJS.ReadStream,
        output: mockOutput as unknown as NodeJS.WriteStream,
      });

      const result = program.getModel() as Counter;
      expect(result.getCount()).toBe(42);
    });
  });

  describe('send', () => {
    it('should not process messages when not running', () => {
      const model = new Counter(0);
      const program = create(model, {
        input: mockInput as unknown as NodeJS.ReadStream,
        output: mockOutput as unknown as NodeJS.WriteStream,
      });

      // Send message before running - should be ignored
      program.send({ type: 'increment' });

      const result = program.getModel() as Counter;
      expect(result.getCount()).toBe(0);
    });
  });

  describe('run', () => {
    it('should run and quit via init command', async () => {
      const model = new QuickQuit();
      const program = create(model, {
        input: mockInput as unknown as NodeJS.ReadStream,
        output: mockOutput as unknown as NodeJS.WriteStream,
      });

      const result = await program.run();
      expect(result.view()).toBe('Quick quit');
    });

    it('should process init command and update model', async () => {
      const model = new WithInitCmd();
      const program = create(model, {
        input: mockInput as unknown as NodeJS.ReadStream,
        output: mockOutput as unknown as NodeJS.WriteStream,
      });

      const result = await program.run();
      expect((result as WithInitCmd).loaded).toBe(true);
    });

    it('should throw if run twice', async () => {
      const model = new QuickQuit();
      const program = create(model, {
        input: mockInput as unknown as NodeJS.ReadStream,
        output: mockOutput as unknown as NodeJS.WriteStream,
      });

      await program.run();

      await expect(program.run()).rejects.toThrow('Program already running or stopped');
    });
  });

  describe('quit', () => {
    it('should quit the program', async () => {
      const model = new Counter();
      const program = create(model, {
        input: mockInput as unknown as NodeJS.ReadStream,
        output: mockOutput as unknown as NodeJS.WriteStream,
      });

      // Run the program in background
      const runPromise = program.run();

      // Wait a tick then quit
      await new Promise(resolve => setTimeout(resolve, 10));
      program.quit();

      const result = await runPromise;
      expect(result).toBeDefined();
    });
  });
});

describe('run function', () => {
  it('should be a convenience wrapper for Program.run', async () => {
    const mockInput = new PassThrough() as unknown as NodeJS.ReadStream;
    const mockOutput = new PassThrough() as unknown as NodeJS.WriteStream;
    (mockInput as unknown as NodeJS.ReadStream).isTTY = false;
    (mockOutput as unknown as NodeJS.WriteStream).isTTY = false;

    const model = new QuickQuit();
    const result = await run(model, {
      input: mockInput,
      output: mockOutput,
    });

    expect(result.view()).toBe('Quick quit');
  });
});

describe('Model integration', () => {
  it('should correctly implement the Elm Architecture pattern', () => {
    // Create initial model
    let model: Counter = new Counter(0);
    expect(model.view()).toBe('Count: 0');

    // Update with increment
    [model] = model.update({ type: 'increment' }) as [Counter, Cmd<CounterMsg>];
    expect(model.view()).toBe('Count: 1');

    // Update with increment again
    [model] = model.update({ type: 'increment' }) as [Counter, Cmd<CounterMsg>];
    expect(model.view()).toBe('Count: 2');

    // Update with decrement
    [model] = model.update({ type: 'decrement' }) as [Counter, Cmd<CounterMsg>];
    expect(model.view()).toBe('Count: 1');
  });

  it('should handle commands returned from update', async () => {
    interface AsyncMsg {
      type: 'start' | 'done';
      value?: number;
    }

    class AsyncModel implements Model<AsyncMsg | QuitMsg> {
      constructor(public value: number = 0, public done: boolean = false) {}

      init(): Cmd<AsyncMsg | QuitMsg> {
        return () => ({ type: 'start' as const });
      }

      update(msg: AsyncMsg | QuitMsg): [Model<AsyncMsg | QuitMsg>, Cmd<AsyncMsg | QuitMsg>] {
        if (msg instanceof QuitMsg) {
          return [this, null];
        }

        switch (msg.type) {
          case 'start':
            return [
              this,
              async () => {
                await new Promise(r => setTimeout(r, 10));
                return { type: 'done' as const, value: 42 };
              },
            ];
          case 'done':
            return [new AsyncModel(msg.value ?? 0, true), () => new QuitMsg()];
        }
      }

      view(): string {
        return this.done ? `Done: ${this.value}` : 'Loading...';
      }
    }

    const mockInput = new PassThrough() as unknown as NodeJS.ReadStream;
    const mockOutput = new PassThrough() as unknown as NodeJS.WriteStream;
    (mockInput as unknown as NodeJS.ReadStream).isTTY = false;
    (mockOutput as unknown as NodeJS.WriteStream).isTTY = false;

    const model = new AsyncModel();
    const result = await run(model, {
      input: mockInput,
      output: mockOutput,
    }) as AsyncModel;

    expect(result.done).toBe(true);
    expect(result.value).toBe(42);
  });
});
