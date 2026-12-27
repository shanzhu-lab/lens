import type { Character } from '../character';
import { load } from '../load';
import type { Character as Entry, Characters, Component, Role as GuderRole, Subcomponent } from './guder';
import { proseOf, type Prose } from './prose';

export type { Prose } from './prose';

/** What a part does in its character: it gives the meaning, the sound, both, or neither. */
export type Role = 'meaning' | 'sound' | 'both' | 'neither';

/** A stroke as SVG path data, with the role of the part it belongs to, if it belongs to one. */
export interface Stroke {
	outline: string;
	role: Role | undefined;
}

/** A glyph with its strokes, or without them where there is no outline of it. */
export interface Drawing {
	glyph: string;
	strokes: Stroke[] | undefined;
}

/** A part of a character, with the character it leads to and with its own parts. */
export interface Part {
	glyph: string | undefined;
	otherGlyphs: string[];
	role: Role;
	form: Form;
	certain: boolean;
	meaning: string | undefined;
	reading: string | undefined;
	target: Character | undefined;
	parts: Part[];
}

/** Guder's explanation of a character. */
export interface Explanation {
	drawings: Drawing[];
	readings: { pinyin: string; gloss: string | undefined }[];
	nature: string | undefined;
	parts: Part[];
	prose: Prose[];
}

interface Outlines {
	meta: { schema: number };
	characters: Record<string, string[]>;
}

/** The form of a character a part is seen in, in Guder's words. */
export type Form = Component['form'];

type Strokes = readonly (readonly number[] | null)[];

const SCHEMA = 1;
const FORMS: Form[] = ['heute', 'traditionell', 'historisch', 'japanisch'];

function roleOf(roles: GuderRole[]): Role {
	const meaning = roles.includes('signifikum');
	const sound = roles.includes('phonetikum');
	return meaning && sound ? 'both' : meaning ? 'meaning' : sound ? 'sound' : 'neither';
}

function isNamed(component: Component): boolean {
	return !component.ids || roleOf(component.roles) !== 'neither';
}

function natureOf({ kind, picture, loan }: Entry): string | undefined {
	const hedge = (certain: boolean | undefined) => (certain === false ? '?' : '');
	const type = kind?.type === '象形' ? 'Piktogramm' : kind?.type === '指事' ? 'Ideogramm' : undefined;
	const shown = picture ? `: ${picture.meaning}${hedge(picture.certain)}` : '';
	const made = type && `${type}${shown}`;
	if (!loan) return made;
	const word = [loan.pinyin?.join('/'), loan.meaning, loan.later && `später ${loan.later}`].filter(Boolean).join(', ');
	const borrowed = `${loan.phonetic ? 'phonetisch entlehnt' : 'entlehnt'}${word && `: ${word}`}${hedge(loan.certain)}`;
	return made ? `${made}; ${borrowed}` : borrowed[0]!.toUpperCase() + borrowed.slice(1);
}

/** Guder's explanations, and the outlines the characters are drawn with. */
export class Chars {
	readonly #outlines: Record<string, string[]>;
	readonly #bySimplified = new Map<string, Entry>();
	readonly #byTraditional = new Map<string, Entry>();
	readonly #byRank = new Map<number, Entry>();

	constructor(guder: Characters, outlines: Outlines) {
		for (const { meta } of [guder, outlines]) {
			if (meta.schema !== SCHEMA) throw new Error(`The characters are of schema ${meta.schema} and not ${SCHEMA}`);
		}
		this.#outlines = outlines.characters;
		for (const entry of guder.characters) {
			this.#bySimplified.set(entry.char, entry);
			this.#byRank.set(entry.rank, entry);
			if (entry.traditional) this.#byTraditional.set(entry.traditional, entry);
		}
	}

	/** Loads the explanations and the outlines. */
	static async load(): Promise<Chars> {
		const files = ['data/characters.json', 'data/outlines.json'].map(async (path) => (await load(path)).json());
		const [guder, outlines] = (await Promise.all(files)) as [Characters, Outlines];
		return new Chars(guder, outlines);
	}

	/** Guder's explanation of a character, if he has one. */
	explain(character: Character): Explanation | undefined {
		const entry = this.#bySimplified.get(character.simplified);
		if (!entry) return undefined;
		return {
			drawings: this.#drawingsOf(entry, character),
			readings: entry.readings.map(({ pinyin, gloss }) => ({ pinyin, gloss: gloss ?? undefined })),
			nature: natureOf(entry),
			parts: this.#partsOf(entry),
			prose: proseOf(entry.text, {
				glyph: (glyph) => this.#targetOf([glyph], entry),
				rank: (rank) => {
					const target = this.#byRank.get(rank);
					return target && target !== entry ? characterOf(target) : undefined;
				}
			})
		};
	}

	#drawingsOf(entry: Entry, { simplified, traditional }: Character): Drawing[] {
		const drawings = [this.#draw(simplified, entry, entry.strokes)];
		const other = traditional === simplified ? entry.traditional : traditional;
		if (!other) return drawings;
		const strokes = other === entry.traditional ? entry.strokesLong : entry.strokesIn?.[other];
		return [...drawings, this.#draw(other, entry, strokes)];
	}

	#draw(glyph: string, { components }: Entry, strokes: Strokes | null | undefined): Drawing {
		const outlines = this.#outlines[glyph];
		if (!outlines) return { glyph, strokes: undefined };
		const drawn: Stroke[] = outlines.map((outline) => ({ outline, role: undefined }));
		for (const [index, component] of components.entries()) {
			if (!isNamed(component)) continue;
			for (const stroke of strokes?.[index] ?? []) {
				if (!drawn[stroke]) throw new Error(`${glyph} has no stroke ${stroke}`);
				drawn[stroke].role = roleOf(component.roles);
			}
		}
		return { glyph, strokes: drawn };
	}

	#partsOf(entry: Entry): Part[] {
		return entry.components
			.map((component, index) => ({ component, index }))
			.filter(({ component }) => isNamed(component))
			.sort((a, b) => FORMS.indexOf(a.component.form) - FORMS.indexOf(b.component.form))
			.map(({ component, index }) => {
				const parts = (entry.subcomponents ?? []).filter(({ of }) => of === index);
				return this.#partOf(component, component.glyph, entry, parts);
			});
	}

	#partOf(
		part: Component | Subcomponent,
		reviewed: string | null | undefined,
		entry: Entry,
		parts: Subcomponent[]
	): Part {
		const [glyph, ...otherGlyphs] = [
			...new Set([part.char, reviewed, part.full, part.variant, part.long, part.older].filter((shape) => !!shape))
		] as string[];
		return {
			glyph,
			otherGlyphs,
			role: roleOf(part.roles),
			form: part.form,
			certain: part.certain,
			meaning: part.meaning ?? undefined,
			reading: part.reading ?? undefined,
			target: this.#targetOf(glyph ? [glyph, ...otherGlyphs] : [], entry),
			parts: parts.map((subcomponent) => this.#partOf(subcomponent, undefined, entry, []))
		};
	}

	#targetOf(glyphs: string[], from: Entry): Character | undefined {
		for (const glyph of glyphs) {
			const entry = this.#bySimplified.get(glyph) ?? this.#byTraditional.get(glyph);
			if (entry && entry !== from) return characterOf(entry);
		}
		return undefined;
	}
}

function characterOf({ char, traditional }: Entry): Character {
	return { simplified: char, traditional: traditional ?? char };
}
