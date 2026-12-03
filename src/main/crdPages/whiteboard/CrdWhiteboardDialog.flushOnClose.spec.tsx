import { describe, expect, it, vi } from 'vitest';
import { acceptWhiteboardCloseIntent, closeCollaborativeWhiteboard } from './CrdWhiteboardDialog';

describe('acceptWhiteboardCloseIntent', () => {
  it('leaves an in-flight import running when unsaved changes block the close', () => {
    const abortImport = vi.fn();

    expect(acceptWhiteboardCloseIntent({ hasUnsaved: true, canPersist: false, abortImport })).toBe(false);
    expect(abortImport).not.toHaveBeenCalled();
  });

  it('accepts a clean close when persistence is unavailable', () => {
    const abortImport = vi.fn();

    expect(acceptWhiteboardCloseIntent({ hasUnsaved: false, canPersist: false, abortImport })).toBe(true);
    expect(abortImport).toHaveBeenCalledOnce();
  });

  it('aborts an in-flight import once the close is accepted', () => {
    const abortImport = vi.fn();

    expect(acceptWhiteboardCloseIntent({ hasUnsaved: true, canPersist: true, abortImport })).toBe(true);
    expect(abortImport).toHaveBeenCalledOnce();
  });
});

describe('closeCollaborativeWhiteboard', () => {
  it('joins the durability owner, then closes; the collaboration service renders the preview', async () => {
    const order: string[] = [];
    const result = await closeCollaborativeWhiteboard({
      requestDurability: async () => void order.push('durability'),
      teardown: () => order.push('teardown'),
    });
    expect(result).toBe(true);
    expect(order).toEqual(['durability', 'teardown']);
  });

  it('closes a draft once its content is durable', async () => {
    const order: string[] = [];
    const result = await closeCollaborativeWhiteboard({
      requestDurability: async () => void order.push('durability'),
      requireDurability: true,
      teardown: () => order.push('teardown'),
    });
    expect(result).toBe(true);
    expect(order).toEqual(['durability', 'teardown']);
  });

  it('closes a board without a live durability owner when durability is not required', async () => {
    const teardown = vi.fn();
    await expect(closeCollaborativeWhiteboard({ teardown })).resolves.toBe(true);
    expect(teardown).toHaveBeenCalledOnce();
  });

  it('keeps the mounted editor open and reports a failed durability operation', async () => {
    const failed = vi.fn();
    const teardown = vi.fn();
    await expect(
      closeCollaborativeWhiteboard({
        requestDurability: async () => Promise.reject(new Error('offline')),
        onDurabilityFailed: failed,
        teardown,
      })
    ).resolves.toBe(false);
    expect(failed).toHaveBeenCalledOnce();
    expect(teardown).not.toHaveBeenCalled();
  });

  it('fails closed for a draft when no live durability owner exists', async () => {
    const failed = vi.fn();
    const teardown = vi.fn();
    await expect(
      closeCollaborativeWhiteboard({
        requireDurability: true,
        onDurabilityFailed: failed,
        teardown,
      })
    ).resolves.toBe(false);
    expect(failed).toHaveBeenCalledOnce();
    expect(teardown).not.toHaveBeenCalled();
  });
});
