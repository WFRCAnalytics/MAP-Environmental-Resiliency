import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';

const target = document.getElementById('app')!;
target.replaceChildren();   // removes the plain "Loading" shell from index.html
export default mount(App, { target });
