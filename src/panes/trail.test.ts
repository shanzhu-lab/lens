import { describe, expect, it } from 'vitest';
import { Trail } from './trail';

describe('Trail', () => {
	it('has no current step while it is empty', () => {
		const trail = new Trail<string>();
		expect(trail.current).toBeUndefined();
		expect(trail.back().current).toBeUndefined();
		expect(trail.forward().current).toBeUndefined();
		expect(trail.walk('清').current).toBe('清');
	});

	it('retraces its steps back and forward', () => {
		const trail = new Trail(['清']).walk('青').walk('生');
		expect(trail.current).toBe('生');
		expect(trail.back().current).toBe('青');
		expect(trail.back().back().current).toBe('清');
		expect(trail.back().back().forward().current).toBe('青');
	});

	it('stays where it is at both ends', () => {
		const trail = new Trail(['清']).walk('青');
		expect(trail.forward()).toBe(trail);
		const first = trail.back();
		expect(first.back()).toBe(first);
	});

	it('drops the steps that followed when a new one is taken', () => {
		const trail = new Trail(['清']).walk('青').walk('生').back().back().walk('水');
		expect(trail.current).toBe('水');
		expect(trail.forward()).toBe(trail);
		expect(trail.back().current).toBe('清');
	});
});
