import { App } from './App'
import { Theme } from './brands/Theme'
import { listenToEditor } from './brands/active'
import './styles.css'
listenToEditor()
export default function GamePage() {
  return (
    <>
      <Theme />
      <App />
    </>
  )
}
