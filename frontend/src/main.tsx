/* @refresh reload */
import { render } from 'solid-js/web'
import './global.css'
import App from './app'

const root = document.getElementById('root')

render(() => <App />, root!)
