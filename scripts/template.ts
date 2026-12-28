import { z } from 'astro/zod';

type Node = {
  type?: string;
  description?: string;
  default?: unknown;
  enum?: unknown[];
  minimum?: number;
  maximum?: number;
  properties?: Record<string, Node>;
  anyOf?: Node[];
};

/** Folds `anyOf: [X, null]`, which is how an optional field reads in JSON Schema, into X. */
function flatten(node: Node): Node {
  const inner = node.anyOf?.map(flatten).filter(({ type }) => type !== 'null') ?? [];
  return Object.assign({}, ...inner, node);
}

function hint({ description, enum: choices, minimum, maximum }: Node): string {
  const range =
    minimum !== undefined && maximum !== undefined && maximum <= 100
      ? `${minimum}–${maximum}`
      : undefined;
  const text = [choices?.join(' | '), range, description].filter(Boolean).join('，');
  return text && `  # ${text}`;
}

function* lines(
  properties: Record<string, Node>,
  values: Record<string, unknown>,
  indent = '',
): Generator<string> {
  for (const [key, raw] of Object.entries(properties)) {
    const node = flatten(raw);
    const value = values[key] ?? node.default;
    const text = Array.isArray(value) ? `[${value.join(', ')}]` : String(value ?? '');
    yield `${indent}${key}:${text && ` ${text}`}${hint(node)}`;
    if (node.properties) yield* lines(node.properties, {}, `${indent}  `);
  }
}

/** Frontmatter with every field of `schema`: given values, then defaults, else blank. */
export function template(schema: z.ZodObject, values: Record<string, unknown>): string {
  const { properties = {} } = z.toJSONSchema(schema, {
    io: 'input',
    unrepresentable: 'any',
  }) as Node;
  return ['---', ...lines(properties, values), '---', '', ''].join('\n');
}
