import { describe, expect, it } from 'vitest';
import { fileIdFromUrl, fileImageSize } from './utils';

describe('fileImageSize', () => {
  const file = '/api/files/01940000-0000-7000-8000-000000000000';

  it('keeps the version of a file replaced in place, and still reads its id', () => {
    expect(fileImageSize(`${file}?v=mxix9kfg`, 'card')).toBe(`${file}?size=card&v=mxix9kfg`);
    expect(fileIdFromUrl(`${file}?v=mxix9kfg`)).toBe('01940000-0000-7000-8000-000000000000');
    expect(fileIdFromUrl(file)).toBe('01940000-0000-7000-8000-000000000000');
  });

  it('picks a level for a canonical file image', () => {
    expect(fileImageSize(file, 'small')).toBe(`${file}?size=small`);
    expect(fileImageSize(file, 'card')).toBe(`${file}?size=card`);
    expect(fileImageSize(file, 'screen')).toBe(`${file}?size=screen`);
  });

  it.each([undefined, 'https://images.example.org' + file, `${file}?download=true`, '/assets/default.png'])(
    'keeps other addresses as supplied (%s)',
    input => expect(fileImageSize(input, 'card')).toBe(input)
  );
});
