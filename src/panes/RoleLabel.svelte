<script lang="ts">
	import type { Role } from '../grammar';

	interface Props {
		role: Role;
	}
	let { role }: Props = $props();

	const labels: Record<Role, string> = {
		subject: 'subj',
		predicate: 'pred',
		object: 'obj',
		attributive: 'attr',
		adverbial: 'adv',
		complement: 'comp',
		pivot: 'pivot'
	};
</script>

<abbr class={['lump', role]} lang="en" title={role}>{labels[role]}</abbr>

<style>
	abbr {
		--subject: #a8412f;
		--object: #8a4fae;
		--lump-ink: var(--cream);
		display: block;
		padding-inline: 0.2rem;
		border-radius: 0.4rem;
		font: 700 0.62rem/0.85rem var(--font);
		text-align: center;
		text-decoration: none;
	}
	.subject,
	.pivot {
		--lump: var(--subject);
	}
	.predicate {
		--lump: #4c6f1d;
	}
	.object {
		--lump: var(--object);
	}
	.attributive {
		--lump: #7d5c17;
	}
	.adverbial {
		--lump: #2f6a7c;
	}
	.complement {
		--lump: #a83a6c;
	}
	.pivot {
		background-image: linear-gradient(90deg, var(--object) 50%, transparent 50%);
	}
</style>
