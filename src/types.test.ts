import { describe, it, expect } from 'vitest';
import { batch, sequence } from './types';
import type { Cmd, Msg, Model } from './types';

describe('batch', () => {
  it('should return null for empty array', () => {
    const result = batch();
    expect(result).toBeNull();
  });

  it('should return null for array of nulls', () => {
    const result = batch(null, null, undefined);
    expect(result).toBeNull();
  });

  it('should return single command unchanged', async () => {
    const cmd: Cmd<string> = () => 'test';
    const result = batch(cmd);
    expect(result).toBe(cmd);
  });

  it('should batch multiple synchronous commands', async () => {
    const cmd1: Cmd<string> = () => 'first';
    const cmd2: Cmd<string> = () => 'second';
    const batched = batch(cmd1, cmd2);

    expect(batched).not.toBeNull();
    const result = await batched!();
    expect(result).toBe('first'); // Returns first message
  });

  it('should batch multiple async commands', async () => {
    const cmd1: Cmd<string> = async () => 'first';
    const cmd2: Cmd<string> = async () => 'second';
    const batched = batch(cmd1, cmd2);

    expect(batched).not.toBeNull();
    const result = await batched!();
    expect(result).toBe('first');
  });

  it('should filter out null and undefined commands', async () => {
    const cmd1: Cmd<string> = () => 'first';
    const cmd2: Cmd<string> = () => 'second';
    const batched = batch(null, cmd1, undefined, cmd2, null);

    expect(batched).not.toBeNull();
    const result = await batched!();
    expect(result).toBe('first');
  });
});

describe('sequence', () => {
  it('should return empty array for no commands', () => {
    const result = sequence();
    expect(result).toEqual([]);
  });

  it('should filter out null and undefined commands', () => {
    const cmd1: Cmd<string> = () => 'first';
    const cmd2: Cmd<string> = () => 'second';
    const result = sequence(null, cmd1, undefined, cmd2, null);

    expect(result).toHaveLength(2);
    expect(result[0]).toBe(cmd1);
    expect(result[1]).toBe(cmd2);
  });

  it('should preserve order of commands', () => {
    const cmd1: Cmd<string> = () => 'first';
    const cmd2: Cmd<string> = () => 'second';
    const cmd3: Cmd<string> = () => 'third';
    const result = sequence(cmd1, cmd2, cmd3);

    expect(result).toHaveLength(3);
    expect(result[0]).toBe(cmd1);
    expect(result[1]).toBe(cmd2);
    expect(result[2]).toBe(cmd3);
  });
});

describe('Model interface', () => {
  it('should allow creating a simple model', () => {
    interface CounterMsg {
      type: 'increment' | 'decrement';
    }

    class Counter implements Model<CounterMsg> {
      constructor(private count: number = 0) {}

      init(): Cmd<CounterMsg> {
        return null;
      }

      update(msg: CounterMsg): [Model<CounterMsg>, Cmd<CounterMsg>] {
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

    const counter = new Counter(5);
    expect(counter.view()).toBe('Count: 5');

    const [newCounter] = counter.update({ type: 'increment' });
    expect(newCounter.view()).toBe('Count: 6');
  });
});
