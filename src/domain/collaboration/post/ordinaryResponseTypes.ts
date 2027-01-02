type OrdinaryResponseType = 'post' | 'link' | 'whiteboard' | 'memo' | 'collabora_document';

export function decodeOrdinaryResponseTypes(types: readonly string[]): OrdinaryResponseType[] {
  return types.flatMap(type => {
    switch (type) {
      case 'text':
      case 'task':
        return ['post'];
      case 'post':
      case 'link':
      case 'whiteboard':
      case 'memo':
      case 'collabora_document':
        return [type];
      default:
        return [];
    }
  });
}
