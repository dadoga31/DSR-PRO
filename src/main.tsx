import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

// Nota: react-konva puede duplicar el montaje de nodos bajo React.StrictMode
// (doble invocación en desarrollo), lo que genera artefactos visuales con los
// Transformers/handlers. Se omite StrictMode intencionadamente.
ReactDOM.createRoot(document.getElementById('root')!).render(<App />)
