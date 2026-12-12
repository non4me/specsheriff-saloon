// The saloon's generator of the types and runtime checks of its RecordFormats (the rule s-gmdsv792bz2smf3).
// It reads the model of the specification from its standard input and prints the generated files as JSON.
import { compile } from "json-schema-to-typescript";

const model = JSON.parse(await new Promise((done) => {
  let text = "";
  process.stdin.on("data", (chunk) => (text += chunk)).on("end", () => done(text));
}));
// A type takes its name from its RecordFormat's title. In the title, every character other than a Latin letter or a
// digit separates words. The name is these words joined together, each starting with a capital letter.
const typeName = (title) => title.split(/[^A-Za-z0-9]+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join("");

// Returns the sids of the RecordFormats that a schema refers to through `$ref` or `identifierOf`, at any depth.
function referred(schema, out = new Set()) {
  if (Array.isArray(schema)) schema.forEach((s) => referred(s, out));
  else if (schema && typeof schema === "object") {
    if (typeof schema.identifierOf === "string") out.add(schema.identifierOf);
    if (typeof schema.$ref === "string" && schema.$ref.startsWith("#s-")) out.add(schema.$ref.slice(1));
    Object.values(schema).forEach((v) => referred(v, out));
  }
  return out;
}

// Returns an array of every object in a schema that has the property `identifierOf`, at any depth, including the schema
// itself.
function identifiers(schema, out = []) {
  if (Array.isArray(schema)) schema.forEach((s) => identifiers(s, out));
  else if (schema && typeof schema === "object") {
    if ("identifierOf" in schema) out.push(schema);
    Object.values(schema).forEach((v) => identifiers(v, out));
  }
  return out;
}

// If a RecordFormat violates one of the requirements for its references (s-bh7ynj3x58sz7ja, s-s3ntyq9zuzw38y4), the
// generator stops with an error and writes no file.
const given = model.nodes.filter((n) => n.kind === "RecordFormat");
for (const n of given) {
  for (const id of identifiers(n.schema)) {
    const extra = Object.keys(id).filter((k) => k !== "identifierOf" && k !== "description");
    if (extra.length) throw new Error(`${n.sid}: an object that holds identifierOf also holds ${extra.join(", ")}`);
  }
  // A name in TypeScript cannot start with a digit. So the generator stops with an error if the name made from a
  // RecordFormat's title would start with one.
  if (/^[^A-Za-z]*[0-9]/.test(n.title)) throw new Error(`${n.sid}: the first word of its title starts with a digit`);
  for (const sid of referred(n.schema)) {
    const target = model.nodes.find((m) => m.sid === sid);
    if (target && target.kind !== "RecordFormat") throw new Error(`${n.sid}: its schema refers to ${sid}, which is a ${target.kind}`);
  }
  const refs = [...referred(n.schema)].sort();
  const links = (n.refs ?? []).filter((r) => r.type === "refers-to" && r.to).map((r) => r.to).sort();
  if (refs.join() !== links.join()) throw new Error(`${n.sid}: its refers-to links go to [${links.join(", ")}], but its schema refers to [${refs.join(", ")}]`);
}

// The model of the specification contains each RecordFormat that has been approved at least once, in its last approved
// wording, and no other RecordFormat. The generator leaves out
// each RecordFormat that refers to a RecordFormat missing from the model. It also leaves out each RecordFormat that refers
// to a RecordFormat that it leaves out (s-qyjw8xez6t6adc3). For a RecordFormat that it leaves out, it generates no type and
// no runtime check, and it reports that RecordFormat to standard error.
let formats = given;
for (;;) {
  const held = new Set(formats.map((n) => n.sid));
  const kept = formats.filter((n) => [...referred(n.schema)].every((sid) => held.has(sid)));
  if (kept.length === formats.length) break;
  formats = kept;
}
const held = new Set(formats.map((n) => n.sid));
for (const n of given) {
  if (held.has(n.sid)) continue;
  const missing = [...referred(n.schema)].filter((sid) => !held.has(sid));
  process.stderr.write(`left out ${n.sid}: it refers to ${missing.join(", ")}, for which no type is generated\n`);
}
const bySid = new Map(formats.map((n) => [n.sid, n]));

// TypeScript would merge two types with the same name into one, so the generator stops with an error and writes no file.
const named = new Map();
for (const n of formats) {
  const name = typeName(n.title);
  if (named.has(name)) throw new Error(`the RecordFormats ${named.get(name)} and ${n.sid} would both give a type named ${name}`);
  named.set(name, n.sid);
}

// A field that contains the identifier of a data record takes the schema of the identifying field of that record's format.
// The field keeps its own description, not the description of the identifying field.
function resolve(schema, forTypes) {
  if (Array.isArray(schema)) return schema.map((s) => resolve(s, forTypes));
  if (!schema || typeof schema !== "object") return schema;
  const out = {};
  for (const [k, v] of Object.entries(schema)) out[k] = resolve(v, forTypes);
  if (typeof out.identifierOf === "string") {
    const target = bySid.get(out.identifierOf);
    const idSchema = target?.identifiedBy && target.schema.properties?.[target.identifiedBy];
    if (!idSchema) throw new Error(`the identifierOf ${out.identifierOf} names a RecordFormat whose identifiedBy names none of its top-level fields`);
    const { description: _, ...idField } = resolve(idSchema, forTypes);
    return out.description === undefined ? idField : { ...idField, description: out.description };
  }
  if (forTypes && typeof out.$ref === "string" && out.$ref.startsWith("#s-")) return { tsType: typeName(bySid.get(out.$ref.slice(1)).title) };
  return out;
}

const blocks = [];
const defs = {};
for (const n of formats) {
  const name = typeName(n.title);
  const ts = await compile(resolve(n.schema, true), name, { bannerComment: "", additionalProperties: false, declareExternallyReferenced: false, format: true });
  blocks.push(`/** @spec ${n.sid} */\n${ts.trim()}\n`);
  defs[name] = { $comment: `@spec ${n.sid}`, $anchor: n.sid, ...resolve(n.schema, false) };
}
const sids = formats.map((n) => n.sid);
process.stdout.write(JSON.stringify([
  { path: "src/generated/types.ts", content: blocks.join("\n"), sids },
  { path: "src/generated/checks.json", content: JSON.stringify({ $schema: "https://json-schema.org/draft/2020-12/schema", $defs: defs }, null, 2) + "\n", sids },
]));
