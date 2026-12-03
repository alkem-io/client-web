import { render } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { WhiteboardEditorShell } from './WhiteboardEditorShell';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

// spec 027 FR-045: like MemoEditorShell, the shell reports its mounted content so a signing result opens above it.
test('reports its mounted editor content', () => {
  const onMounted = vi.fn();
  render(
    <WhiteboardEditorShell open={true} onClose={vi.fn()} title="Board" onMounted={onMounted}>
      <p>canvas</p>
    </WhiteboardEditorShell>
  );
  const content = onMounted.mock.lastCall?.[0] as HTMLElement;
  expect(content).toBeInstanceOf(HTMLElement);
  expect(content.textContent).toContain('canvas');
});
