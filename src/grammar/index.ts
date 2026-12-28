import { load } from '../load';

/** The part words play in a sentence. A pivot is the object of one verb and the subject of the next. */
export type Role = 'subject' | 'predicate' | 'object' | 'attributive' | 'adverbial' | 'complement' | 'pivot';

/** Tokens in a row that play a role together, from the one at `start` up to the one before `end`. */
export interface Group {
	role: Role;
	start: number;
	end: number;
}

/** What the rules say of a sentence. Both lists are empty where they do not settle it. */
export interface Analysis {
	/** The roles of the words, in order and never overlapping. */
	roles: Group[];
	/** The verbs and clauses that play a role as a whole, over the roles of their own words. */
	phrases: Group[];
}

/** What the module exports: see `docs/WEB.md` of sentence-roles. */
interface Exports {
	memory: WebAssembly.Memory;
	reserve(bytes: number): number;
	analyze(): number;
}

const SEPARATOR = '\0';

/** The rules of sentence-roles, which mark the parts of a sentence of simplified Chinese. */
export class Grammar {
	readonly #exports: Exports;

	private constructor(exports: Exports) {
		this.#exports = exports;
	}

	/** Starts the module and lets it read its dictionary, so that no sentence has to wait for that. */
	static async start(module: BufferSource): Promise<Grammar> {
		const { instance } = await WebAssembly.instantiate(module);
		const grammar = new Grammar(instance.exports as unknown as Exports);
		grammar.analyze([]);
		return grammar;
	}

	/** Loads the module and starts it. */
	static async load(): Promise<Grammar> {
		return Grammar.start(await (await load('data/sentence-roles.wasm')).arrayBuffer());
	}

	/** The roles in a sentence, cut into words and what stands between them. */
	analyze(tokens: string[]): Analysis {
		const { memory, reserve, analyze } = this.#exports;
		const sentence = new TextEncoder().encode(tokens.join(SEPARATOR));
		const room = reserve(sentence.length);
		new Uint8Array(memory.buffer).set(sentence, room);
		const start = analyze();
		const bytes = new Uint8Array(memory.buffer);
		return JSON.parse(new TextDecoder().decode(bytes.subarray(start, bytes.indexOf(0, start)))) as Analysis;
	}
}
