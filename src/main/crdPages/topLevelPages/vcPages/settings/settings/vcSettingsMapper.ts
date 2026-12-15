import type { PromptGraph } from '@/core/apollo/generated/graphql-schema';
import { SearchVisibility } from '@/core/apollo/generated-v2/graphql-schema';
import type {
  VcPromptGraphNode,
  VcPromptGraphProperty,
} from '@/crd/components/virtualContributor/settings/VCPromptGraphCard.types';
import type {
  VcAiEngine,
  VcBodyOfKnowledgeType,
  VcSearchVisibility,
} from '@/crd/components/virtualContributor/settings/VCSettingsTabView.types';
import type {
  FormNodeValue,
  PromptGraphNode as LegacyPromptGraphNode,
} from '@/domain/community/virtualContributorAdmin/components/promptGraph/types';
import {
  prepareGraph,
  transformNodeToPromptGraphNode,
} from '@/domain/community/virtualContributorAdmin/components/promptGraph/utils';

/**
 * GraphQL → plain-string-union enum bridges for the VC Settings tab view.
 * The CRD components see only the lowercase plain-TS unions; the integration
 * hook maps generated enums into them via these helpers (FR-006).
 */

export const mapSearchVisibilityToView = (server: `${SearchVisibility}` | null | undefined): VcSearchVisibility => {
  switch (server) {
    case SearchVisibility.Public:
      return 'public';
    case SearchVisibility.Hidden:
      return 'hidden';
    default:
      return 'account';
  }
};

export const mapSearchVisibilityToServer = (view: VcSearchVisibility): SearchVisibility => {
  switch (view) {
    case 'public':
      return SearchVisibility.Public;
    case 'hidden':
      return SearchVisibility.Hidden;
    default:
      return SearchVisibility.Account;
  }
};

export const mapEngineToView = (engine: string | null | undefined): VcAiEngine | undefined => {
  if (!engine) return undefined;
  switch (engine) {
    case 'expert':
      return 'expert';
    case 'openai-assistant':
      return 'openaiAssistant';
    case 'generic':
      return 'genericOpenai';
    case 'libra-flow':
      return 'libraFlow';
    case 'guidance':
      return 'guidance';
    default:
      return 'alkemio';
  }
};

export const mapBokTypeToView = (type: string | null | undefined): VcBodyOfKnowledgeType | undefined => {
  switch (type) {
    case 'space':
      return 'alkemioSpace';
    case 'knowledge_base':
      return 'alkemioKnowledgeBase';
    default:
      return undefined;
  }
};

export type EngineCardVisibility = {
  showBodyOfKnowledge: boolean;
  showPrompt: boolean;
  showExternalConfig: boolean;
};

/**
 * Engine-conditional sub-section truth table — Decision #17 in research.md.
 * Pure function on view-side enums.
 */
export const computeEngineCardVisibility = (params: {
  engine: VcAiEngine | undefined;
  bodyOfKnowledgeType: VcBodyOfKnowledgeType | undefined;
}): EngineCardVisibility => {
  const { engine, bodyOfKnowledgeType } = params;
  return {
    showBodyOfKnowledge:
      bodyOfKnowledgeType === 'alkemioSpace' || bodyOfKnowledgeType === 'alkemioKnowledgeBase' || engine === 'guidance',
    showPrompt: engine === 'genericOpenai' || engine === 'libraFlow' || engine === 'openaiAssistant',
    showExternalConfig: engine === 'libraFlow' || engine === 'openaiAssistant' || engine === 'genericOpenai',
  };
};

export const PROVIDER_DEFAULT_MODEL = 'provider-default';

export const OPENAI_MODEL_OPTIONS = ['gpt-5.4-mini', 'gpt-5.4', 'gpt-5.4-nano'].map(value => ({ value, label: value }));

// Stored enum values remain readable independently of the models offered for new choices.
export const LEGACY_OPENAI_MODEL_IDS = [
  ...OPENAI_MODEL_OPTIONS.map(option => option.value),
  'gpt-5-mini',
  'gpt-5',
  'gpt-4.1',
  'gpt-4.1-mini',
  'gpt-4.1-nano',
  'gpt-4o',
  'gpt-4o-mini',
  'o3',
  'o3-mini',
  'o4-mini',
];

type GraphPropertySchema = {
  type: string;
  description?: string;
  [key: string]: unknown;
};

type UnifiedPromptGraph = {
  state: { properties: Record<string, unknown>; [key: string]: unknown };
  nodes: {
    name: string;
    type: string;
    input_variables?: string[];
    prompt?: string;
    output?: {
      properties: Record<string, GraphPropertySchema>;
      required?: string[];
      [key: string]: unknown;
    };
    [key: string]: unknown;
  }[];
  edges: unknown[];
  [key: string]: unknown;
};

export type SavedPromptGraph = PromptGraph | UnifiedPromptGraph;

const isUnifiedPromptGraph = (graph: SavedPromptGraph): graph is UnifiedPromptGraph =>
  Boolean(graph.state?.properties && !Array.isArray(graph.state.properties));

/** Variables always available at the START of the graph (matches the legacy editor). */
const BASE_INPUT_VARIABLES = ['conversation', 'display_name', 'description'];

/**
 * Maps the server `PromptGraph` to the CRD card's ordered, editable node list.
 * Uses the legacy `prepareGraph` traversal for START→END ordering. The terminal
 * START/END markers are dropped (rendered as fixed Start/End bookends by the
 * card and preserved verbatim on save), but their outputs still feed the
 * accumulating `availableInputVariables` — the base START variables plus every
 * upstream node's output properties, matching the legacy editor.
 */
export const mapPromptGraphToNodes = (promptGraph: SavedPromptGraph | null | undefined): VcPromptGraphNode[] => {
  if (!promptGraph?.nodes?.length) return [];

  if (isUnifiedPromptGraph(promptGraph)) {
    return promptGraph.nodes.map(node => ({
      name: node.name,
      system: node.type !== 'llm',
      inputVariables: node.input_variables ?? [],
      availableInputVariables: Object.keys(promptGraph.state.properties),
      prompt: node.prompt ?? '',
      outputProperties: Object.entries(node.output?.properties ?? {}).map(([name, property]) => ({
        name,
        type: property.type,
        description: property.description ?? '',
        optional: !node.output?.required?.includes(name),
      })),
    }));
  }

  const byName = new Map<string, LegacyPromptGraphNode>();
  for (const node of promptGraph.nodes) {
    if (node.name) byName.set(node.name, node as unknown as LegacyPromptGraphNode);
  }

  const ordered = prepareGraph(promptGraph);
  const seen = new Set<string>();
  const result: VcPromptGraphNode[] = [];

  const toViewNode = (name: string, real: LegacyPromptGraphNode, available: string[]): VcPromptGraphNode => ({
    name,
    system: real.system ?? false,
    inputVariables: real.input_variables ?? [],
    availableInputVariables: available,
    prompt: real.prompt ?? '',
    outputProperties: (real.output?.properties ?? []).map(
      (p): VcPromptGraphProperty => ({
        name: p.name,
        type: p.type,
        optional: p.optional,
        description: p.description,
      })
    ),
  });

  // Walk the START→END path, accumulating each node's available variables.
  let available: string[] = [...BASE_INPUT_VARIABLES];
  for (const pathNode of ordered) {
    const name = pathNode.name;
    if (!name || seen.has(name)) continue;
    const real = byName.get(name);
    if (!real) continue;
    seen.add(name);
    if (name !== 'START' && name !== 'END') {
      result.push(toViewNode(name, real, [...available]));
    }
    const outputProps = (real.output?.properties ?? []).map(p => p.name).filter(Boolean);
    available = available.concat(outputProps);
  }

  // Fallback: nodes not reached by the path traversal (no upstream context).
  for (const node of promptGraph.nodes) {
    const name = node.name;
    if (!name || seen.has(name) || name === 'START' || name === 'END') continue;
    seen.add(name);
    result.push(toViewNode(name, node as unknown as LegacyPromptGraphNode, []));
  }

  return result;
};

/**
 * Rebuilds the server `promptGraph.nodes` array from the edited CRD nodes,
 * merging edits back over the original array in place — mirroring the legacy MUI
 * editor. Only editable user nodes are rebuilt; system nodes and the terminal
 * START/END markers are preserved verbatim from the original graph (they are
 * read-only in the editor and may carry fields the CRD shape doesn't model).
 * Replacing the whole array (the previous behaviour) silently deleted START/END
 * while the edges still referenced them, corrupting the graph topology.
 */
export const mapNodesToPromptGraph = (nodes: VcPromptGraphNode[], original: SavedPromptGraph | null | undefined) => {
  if (original && isUnifiedPromptGraph(original)) {
    return {
      ...original,
      nodes: original.nodes.map(node => {
        const edited = nodes.find(edit => edit.name === node.name);
        if (!edited || node.type !== 'llm') return node;
        const properties = Object.fromEntries(
          edited.outputProperties.map(property => {
            const schema = node.output?.properties[property.name];
            return [
              property.name,
              {
                ...schema,
                type: property.type,
                ...(property.description !== (schema?.description ?? '') && { description: property.description }),
              },
            ];
          })
        );
        return {
          ...node,
          ...(edited.prompt !== (node.prompt ?? '') && { prompt: edited.prompt }),
          ...((node.output || edited.outputProperties.length > 0) && {
            output: {
              type: 'object',
              ...node.output,
              properties,
              ...((node.output?.required || edited.outputProperties.some(p => !p.optional)) && {
                required: edited.outputProperties.filter(p => !p.optional).map(p => p.name),
              }),
            },
          }),
        };
      }),
    };
  }

  const edited: Record<string, FormNodeValue> = {};
  for (const node of nodes) {
    edited[node.name] = {
      input_variables: node.inputVariables ?? [],
      prompt: node.prompt ?? '',
      output: { properties: node.outputProperties },
      system: node.system,
    };
  }

  const mergedNodes = (original?.nodes ?? []).map(node => {
    const name = node.name;
    const editable = Boolean(name && edited[name] && !node.system && name !== 'START' && name !== 'END');
    return editable ? transformNodeToPromptGraphNode(name as string, edited[name as string]) : node;
  });

  return {
    ...(original ?? { nodes: [], edges: [] }),
    nodes: mergedNodes,
  };
};
