import { mount } from 'svelte';
import './app.css';
import { isStored } from './offline';
import Start from './panes/Start.svelte';
import { keepPageSize } from './panes/trackpad';

keepPageSize();
mount(Start, { target: document.body, props: { stored: import.meta.env.DEV || (await isStored()) } });
