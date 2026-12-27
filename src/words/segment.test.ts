import { describe, expect, it } from 'vitest';
import { Segmenter } from './segment';

const frequencies = new Map([
	['请', 5.4],
	['勿', 3.9],
	['吸', 4.2],
	['烟', 4.6],
	['吸烟', 4.3],
	['请勿吸烟', 0],
	['研究', 5.5],
	['研究生', 4.6],
	['生', 5.3],
	['命', 4.9],
	['生命', 5.3],
	['起源', 4.2],
	['宫', 4.3],
	['保', 4.7],
	['鸡', 4.8],
	['丁', 4.5],
	['宫保鸡丁', 0],
	['卡拉OK', 3.2],
	['的', 7.8],
	['是', 7.4],
	['的是', 0],
	['OK', 4.5]
]);
const segmenter = new Segmenter((word) => frequencies.get(word), 4);

function words(text: string): string[] {
	return segmenter.split(text).map((segment) => segment.text);
}

describe('Segmenter', () => {
	it('prefers the most probable words over the longest one', () => {
		expect(words('研究生命起源')).toEqual(['研究', '生命', '起源']);
	});

	it('keeps a headword without a frequency whole when its parts are rarer together', () => {
		expect(words('宫保鸡丁')).toEqual(['宫保鸡丁']);
		expect(words('请勿吸烟')).toEqual(['请勿吸烟']);
	});

	it('splits a headword without a frequency into very frequent words', () => {
		expect(words('的是')).toEqual(['的', '是']);
	});

	it('finds words that mix scripts and leaves other text in one piece', () => {
		expect(segmenter.split('OK 卡拉OK 38.5')).toEqual([
			{ text: 'OK ', start: 0, chinese: false },
			{ text: '卡拉OK', start: 3, chinese: true },
			{ text: ' 38.5', start: 7, chinese: false }
		]);
	});

	it('gives a character without an entry a segment of its own', () => {
		expect(segmenter.split('𠮷命')).toEqual([
			{ text: '𠮷', start: 0, chinese: true },
			{ text: '命', start: 2, chinese: true }
		]);
	});

	it('splits an empty text into nothing', () => {
		expect(segmenter.split('')).toEqual([]);
	});
});
